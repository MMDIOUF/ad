/**
 * documents.js — Gestion documentaire (upload, liste, download, delete)
 *
 * NOTE: Ce module utilise une implémentation multipart native basée sur
 * les streams Node.js. Si vous souhaitez utiliser multer, installez-le :
 *   npm install multer
 * puis remplacez le parseMultipart par multer({ dest: 'server/uploads/' })
 *
 * Routes :
 *   POST   /api/documents/upload          — upload d'un fichier
 *   GET    /api/documents                 — liste (?entityType=X&entityId=Y)
 *   GET    /api/documents/:id/download    — téléchargement
 *   DELETE /api/documents/:id             — suppression
 */

import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { pool } from "../lib/db/pool.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Répertoire de stockage des fichiers uploadés
const UPLOADS_DIR = path.resolve("server/uploads");

// S'assurer que le répertoire existe
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Types MIME autorisés
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/zip",
  "application/x-zip-compressed",
]);

// Limite de taille (20 Mo)
const MAX_SIZE_BYTES = 20 * 1024 * 1024;

// ---------------------------------------------------------------------------
// Utilitaire : parsing multipart natif (sans multer)
// ---------------------------------------------------------------------------
function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers["content-type"] || "";
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^\s;]+))/i);
    if (!boundaryMatch) {
      return reject(new Error("Boundary multipart non trouvé"));
    }
    const boundary = boundaryMatch[1] || boundaryMatch[2];

    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("error", reject);
    req.on("end", () => {
      try {
        const body = Buffer.concat(chunks);
        const fields = {};
        const files = {};

        const delimBuf = Buffer.from(`\r\n--${boundary}`);
        const startBuf = Buffer.from(`--${boundary}`);

        // Trouver toutes les parties
        let offset = body.indexOf(startBuf);
        if (offset === -1) return resolve({ fields, files });
        offset += startBuf.length;

        while (offset < body.length) {
          // Saut de ligne après boundary
          if (body[offset] === 0x0d && body[offset + 1] === 0x0a) {
            offset += 2;
          } else if (body[offset] === 0x2d && body[offset + 1] === 0x2d) {
            break; // fin --boundary--
          } else {
            break;
          }

          // Trouver fin des headers (double CRLF)
          const headerEnd = body.indexOf(Buffer.from("\r\n\r\n"), offset);
          if (headerEnd === -1) break;

          const headerStr = body.slice(offset, headerEnd).toString("utf8");
          offset = headerEnd + 4;

          // Trouver le prochain boundary
          const nextBoundary = body.indexOf(delimBuf, offset);
          const partEnd = nextBoundary === -1 ? body.length : nextBoundary;
          const partData = body.slice(offset, partEnd);
          offset = nextBoundary === -1 ? body.length : nextBoundary + delimBuf.length;

          // Analyser les headers de la partie
          const dispMatch = headerStr.match(/Content-Disposition:[^\r\n]*name="([^"]+)"/i);
          const filenameMatch = headerStr.match(/Content-Disposition:[^\r\n]*filename="([^"]*)"/i);
          const mimeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);

          if (!dispMatch) continue;

          const fieldName = dispMatch[1];

          if (filenameMatch) {
            // C'est un fichier
            const originalName = filenameMatch[1] || "upload";
            const mimeType = mimeMatch ? mimeMatch[1].trim() : "application/octet-stream";
            files[fieldName] = {
              originalName,
              mimeType,
              buffer: partData,
              size: partData.length,
            };
          } else {
            // C'est un champ texte
            fields[fieldName] = partData.toString("utf8");
          }
        }

        resolve({ fields, files });
      } catch (e) {
        reject(e);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// POST /api/documents/upload
// ---------------------------------------------------------------------------
router.post("/upload", requireAuth, async (req, res) => {
  try {
    const { fields, files } = await parseMultipart(req);

    const fileEntry = files.file;
    if (!fileEntry) {
      return res.status(400).json({ message: "Aucun fichier fourni (champ 'file' requis)" });
    }

    const { entityType, entityId } = fields;
    if (!entityType || !entityId) {
      return res.status(400).json({ message: "entityType et entityId sont requis" });
    }

    // Vérifications
    if (!ALLOWED_MIME_TYPES.has(fileEntry.mimeType)) {
      return res.status(400).json({ message: `Type de fichier non autorisé : ${fileEntry.mimeType}` });
    }
    if (fileEntry.size > MAX_SIZE_BYTES) {
      return res.status(400).json({ message: `Fichier trop volumineux (max ${MAX_SIZE_BYTES / 1024 / 1024} Mo)` });
    }
    if (fileEntry.size === 0) {
      return res.status(400).json({ message: "Le fichier est vide" });
    }

    // Nom unique sur le disque
    const ext = path.extname(fileEntry.originalName) || "";
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
    const filePath = path.join(UPLOADS_DIR, uniqueName);

    // Écriture sur disque
    fs.writeFileSync(filePath, fileEntry.buffer);

    // Insertion en base
    const { rows } = await pool.query(
      `INSERT INTO documents
         (name, original_name, file_path, mime_type, size_bytes, entity_type, entity_id, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        uniqueName,
        fileEntry.originalName,
        filePath,
        fileEntry.mimeType,
        fileEntry.size,
        entityType,
        parseInt(entityId, 10),
        req.auth.userId ? parseInt(req.auth.userId, 10) : null,
      ]
    );

    const doc = rows[0];

    // Enrichir avec le nom de l'auteur
    let uploaderName = null;
    if (doc.uploaded_by) {
      const uRow = await pool.query("SELECT full_name FROM users WHERE id = $1", [doc.uploaded_by]);
      uploaderName = uRow.rows[0]?.full_name || null;
    }

    return res.status(201).json({ ...doc, uploader_name: uploaderName });
  } catch (err) {
    console.error("[documents/upload]", err);
    return res.status(500).json({ message: "Erreur lors de l'upload", detail: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/documents?entityType=X&entityId=Y
// ---------------------------------------------------------------------------
router.get("/", requireAuth, async (req, res) => {
  const { entityType, entityId } = req.query;
  if (!entityType || !entityId) {
    return res.status(400).json({ message: "entityType et entityId sont requis" });
  }

  try {
    const { rows } = await pool.query(
      `SELECT d.*, u.full_name AS uploader_name
       FROM documents d
       LEFT JOIN users u ON u.id = d.uploaded_by
       WHERE d.entity_type = $1 AND d.entity_id = $2
       ORDER BY d.created_at DESC`,
      [entityType, parseInt(entityId, 10)]
    );
    return res.json(rows);
  } catch (err) {
    console.error("[documents/list]", err);
    return res.status(500).json({ message: "Erreur lors de la récupération des documents" });
  }
});

// ---------------------------------------------------------------------------
// GET /api/documents/:id/download
// ---------------------------------------------------------------------------
router.get("/:id/download", requireAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const { rows } = await pool.query("SELECT * FROM documents WHERE id = $1", [parseInt(id, 10)]);
    if (!rows.length) {
      return res.status(404).json({ message: "Document non trouvé" });
    }

    const doc = rows[0];
    if (!fs.existsSync(doc.file_path)) {
      return res.status(404).json({ message: "Fichier introuvable sur le disque" });
    }

    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(doc.original_name)}"`);
    res.setHeader("Content-Type", doc.mime_type || "application/octet-stream");
    res.setHeader("Content-Length", doc.size_bytes);

    const stream = fs.createReadStream(doc.file_path);
    stream.pipe(res);
  } catch (err) {
    console.error("[documents/download]", err);
    return res.status(500).json({ message: "Erreur lors du téléchargement" });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/documents/:id
// ---------------------------------------------------------------------------
router.delete("/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  const userId = req.auth.userId ? parseInt(req.auth.userId, 10) : null;
  const userRole = req.auth.role || "";
  const isAdmin = ["DGAP-DIR", "DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-INS"].includes(userRole);

  try {
    const { rows } = await pool.query("SELECT * FROM documents WHERE id = $1", [parseInt(id, 10)]);
    if (!rows.length) {
      return res.status(404).json({ message: "Document non trouvé" });
    }

    const doc = rows[0];

    // Vérification des droits : auteur ou admin
    if (!isAdmin && doc.uploaded_by !== userId) {
      return res.status(403).json({ message: "Vous n'êtes pas autorisé à supprimer ce document" });
    }

    // Supprimer le fichier physique
    try {
      if (fs.existsSync(doc.file_path)) {
        fs.unlinkSync(doc.file_path);
      }
    } catch (fsErr) {
      console.warn("[documents/delete] Impossible de supprimer le fichier physique :", fsErr.message);
    }

    // Supprimer l'enregistrement en base
    await pool.query("DELETE FROM documents WHERE id = $1", [parseInt(id, 10)]);

    return res.json({ success: true, message: "Document supprimé" });
  } catch (err) {
    console.error("[documents/delete]", err);
    return res.status(500).json({ message: "Erreur lors de la suppression" });
  }
});

export function registerDocumentsRoutes(app) {
  app.use("/api/documents", router);
}

export default router;
