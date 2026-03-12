# 🔧 Solutions Techniques Détaillées

## 1. Backend : Choix d'Architecture

### Option A : Migrer vers "admin ta" (RECOMMANDÉ)
**Avantages :**
- Backend déjà configuré (Express + PostgreSQL)
- Socket.io déjà intégré
- Tests E2E existants
- Structure mature

**Actions :**
```bash
# 1. Copier les composants manquants du projet principal
# 2. Synchroniser les types TypeScript
# 3. Migrer les mocks vers vraies API
# 4. Tester et valider
```

### Option B : Backend from Scratch
**Stack recommandée :**
```typescript
// Backend
- Node.js + Express.js
- PostgreSQL (base de données)
- Prisma ORM (typage TypeScript)
- Socket.io (temps réel)
- Redis (cache et sessions)
- JWT (authentification)

// Déploiement
- Docker + Docker Compose
- Nginx (reverse proxy)
- PM2 (process manager)
```

## 2. Sécurité : Implémentation Complète

### 2.1 Authentification Sécurisée

```typescript
// server/middleware/auth.ts
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

// Génération de tokens
export const generateTokens = (userId: string) => {
  const accessToken = jwt.sign(
    { userId },
    process.env.JWT_SECRET!,
    { expiresIn: '15m' }
  );
  
  const refreshToken = jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: '7d' }
  );
  
  return { accessToken, refreshToken };
};

// Hash de mot de passe
export const hashPassword = async (password: string) => {
  return bcrypt.hash(password, 12);
};

// Vérification
export const verifyPassword = async (password: string, hash: string) => {
  return bcrypt.compare(password, hash);
};

// Middleware de protection
export const requireAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw new Error('No token');
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' });
  }
};

// Middleware de rôle
export const requireRole = (...roles: string[]) => {
  return async (req, res, next) => {
    const user = await getUserById(req.userId);
    if (!roles.includes(user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};
```

### 2.2 Rate Limiting

```typescript
// server/middleware/rateLimiter.ts
import rateLimit from 'express-rate-limit';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 tentatives
  message: 'Trop de tentatives de connexion',
});

export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requêtes
});
```

## 3. Système de Documents Complet

### 3.1 Upload avec Progression

```typescript
// server/routes/documents.ts
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Type de fichier non autorisé'));
    }
  },
});

router.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    const document = await db.document.create({
      data: {
        name: req.file!.originalname,
        path: req.file!.path,
        size: req.file!.size,
        mimeType: req.file!.mimetype,
        uploadedBy: req.userId,
        projectId: req.body.projectId,
      },
    });
    
    res.json(document);
  } catch (error) {
    res.status(500).json({ error: 'Upload failed' });
  }
});
```

### 3.2 Prévisualisation

```typescript
// client/components/DocumentPreview.tsx
import { useState } from 'react';
import { Document, Page } from 'react-pdf';

export const DocumentPreview = ({ url, mimeType }) => {
  if (mimeType === 'application/pdf') {
    return (
      <Document file={url}>
        <Page pageNumber={1} />
      </Document>
    );
  }
  
  if (mimeType.startsWith('image/')) {
    return <img src={url} alt="Preview" className="max-w-full" />;
  }
  
  return <div>Prévisualisation non disponible</div>;
};
```

## 4. Notifications Temps Réel

### 4.1 Configuration Socket.io

```typescript
// server/socket.ts
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

export const setupSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL },
  });
  
  // Authentification
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!);
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });
  
  io.on('connection', (socket) => {
    console.log('User connected:', socket.userId);
    
    // Rejoindre la room de l'utilisateur
    socket.join(`user:${socket.userId}`);
    
    // Rejoindre les rooms des projets
    socket.on('join:project', (projectId) => {
      socket.join(`project:${projectId}`);
    });
    
    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.userId);
    });
  });
  
  return io;
};

// Envoyer une notification
export const sendNotification = (io, userId, notification) => {
  io.to(`user:${userId}`).emit('notification', notification);
};
```

### 4.2 Client React

```typescript
// client/hooks/useSocket.ts
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/contexts/AuthContext';

export const useSocket = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const { user } = useAuth();
  
  useEffect(() => {
    if (!user) return;
    
    const token = localStorage.getItem('authToken');
    const newSocket = io(process.env.VITE_API_URL!, {
      auth: { token },
    });
    
    newSocket.on('notification', (notification) => {
      // Afficher toast
      toast({
        title: notification.title,
        description: notification.message,
      });
    });
    
    setSocket(newSocket);
    
    return () => {
      newSocket.close();
    };
  }, [user]);
  
  return socket;
};
```

## 5. Système de Rapports

### 5.1 Génération PDF

```typescript
// server/services/reportService.ts
import PDFDocument from 'pdfkit';
import fs from 'fs';

export const generatePDFReport = async (data, outputPath) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(outputPath);
    
    doc.pipe(stream);
    
    // En-tête
    doc.fontSize(20).text('Rapport de Performance', { align: 'center' });
    doc.moveDown();
    
    // Contenu
    doc.fontSize(12);
    data.forEach(item => {
      doc.text(`${item.label}: ${item.value}`);
    });
    
    doc.end();
    
    stream.on('finish', () => resolve(outputPath));
    stream.on('error', reject);
  });
};
```

### 5.2 Export Excel

```typescript
// server/services/excelService.ts
import ExcelJS from 'exceljs';

export const generateExcelReport = async (data, outputPath) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Rapport');
  
  // En-têtes
  worksheet.columns = [
    { header: 'Métrique', key: 'metric', width: 30 },
    { header: 'Valeur', key: 'value', width: 15 },
    { header: 'Évolution', key: 'change', width: 15 },
  ];
  
  // Données
  data.forEach(item => {
    worksheet.addRow(item);
  });
  
  // Style
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF4472C4' },
  };
  
  await workbook.xlsx.writeFile(outputPath);
  return outputPath;
};
```

## 6. Gestion des Projets - Import de Données

### 6.1 Parser Excel/CSV Robuste

```typescript
// server/services/importService.ts
import XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';

export const parseFile = async (filePath: string, fileType: string) => {
  if (fileType === 'xlsx' || fileType === 'xls') {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(sheet);
  }
  
  if (fileType === 'csv') {
    const content = await fs.readFile(filePath, 'utf-8');
    return parse(content, {
      columns: true,
      skip_empty_lines: true,
    });
  }
  
  throw new Error('Format non supporté');
};

// Validation des données
export const validateImportData = (data: any[], mapping: ColumnMapping) => {
  const errors: string[] = [];
  
  data.forEach((row, index) => {
    mapping.items.forEach(col => {
      if (col.isKey && !row[col.source]) {
        errors.push(`Ligne ${index + 1}: ${col.source} est requis`);
      }
      
      if (col.type === 'number' && isNaN(Number(row[col.source]))) {
        errors.push(`Ligne ${index + 1}: ${col.source} doit être un nombre`);
      }
    });
  });
  
  return errors;
};
```

## 7. Tests Automatisés

### 7.1 Tests Unitaires (Vitest)

```typescript
// src/services/__tests__/authService.test.ts
import { describe, it, expect, vi } from 'vitest';
import { authService } from '../authService';

describe('authService', () => {
  it('should login successfully', async () => {
    const credentials = {
      identifier: 'test@example.com',
      password: 'password123',
    };
    
    const response = await authService.login(credentials);
    
    expect(response).toHaveProperty('token');
    expect(response).toHaveProperty('user');
    expect(response.user.email).toBe(credentials.identifier);
  });
  
  it('should fail with invalid credentials', async () => {
    const credentials = {
      identifier: 'test@example.com',
      password: 'wrongpassword',
    };
    
    await expect(authService.login(credentials)).rejects.toThrow();
  });
});
```

### 7.2 Tests E2E (Playwright)

```typescript
// e2e/login.spec.ts
import { test, expect } from '@playwright/test';

test('user can login', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  
  await page.fill('input[name="identifier"]', 'test@example.com');
  await page.fill('input[name="password"]', 'password123');
  await page.click('button[type="submit"]');
  
  await expect(page).toHaveURL('http://localhost:3000/dashboard');
  await expect(page.locator('h1')).toContainText('Tableau de bord');
});
```

## 8. Déploiement Docker

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/ipsos
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - db
      - redis
  
  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
      - POSTGRES_DB=ipsos
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

## Prochaines Étapes

1. Choisir l'option backend (A ou B)
2. Implémenter l'authentification sécurisée
3. Créer les API endpoints manquants
4. Connecter le frontend aux vraies API
5. Ajouter les tests
6. Déployer en staging
