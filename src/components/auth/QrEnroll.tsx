import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import apiClient from "@/services/api/config";

export function QrEnroll() {
  const { user, updateUserProfile } = useAuth();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isSuccess, setIsSuccess] = useState(false);
  const [qrLib, setQrLib] = useState<null | { toDataURL: (text: string, options?: any) => Promise<string> }>(null);

  const getQrLib = async () => {
    if (qrLib) return qrLib;
    const module = await import("qrcode");
    const next = { toDataURL: module.toDataURL };
    setQrLib(next);
    return next;
  };

  // Charger le QR existant si présent dans le profil utilisateur
  useEffect(() => {
    if (user?.qrToken) {
      generateLocalQr(user.qrToken);
      setIsSuccess(true);
    }
  }, [user?.qrToken]);

  const generateLocalQr = async (payload: string) => {
    try {
      const qr = await getQrLib();
      const url = await qr.toDataURL(payload, {
        width: 300,
        margin: 2,
        color: {
          dark: "#4f46e5", // Indigo-600
          light: "#ffffff"
        }
      });
      setQrDataUrl(url);
    } catch (e) {
      console.error("Local QR generation failed", e);
    }
  };

  const handleGenerate = async () => {
    if (!user?.id) {
      setError("Utilisateur non identifié");
      return;
    }
    setIsLoading(true);
    setError(null);
    setQrDataUrl(null);
    setIsSuccess(false);

    try {
      const data = await apiClient<{ qrToken?: string; message?: string }>("/auth/qr/enroll", {
        method: "POST",
        body: {
          identifier: user.id,
        },
      });

      const qrToken = String(data?.qrToken || "").trim();
      if (!qrToken) {
        throw new Error(data?.message || "QR non retourné par le serveur");
      }

      // Mettre à jour le profil utilisateur dans le contexte global
      await updateUserProfile({ qrToken });

      await generateLocalQr(qrToken);
      setIsSuccess(true);
    } catch (e: any) {
      setError(e?.message || "Erreur lors de la génération du QR");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          type="button"
          variant={isSuccess ? "outline" : "default"}
          className="flex-1"
          disabled={isLoading}
          onClick={handleGenerate}
        >
          {isLoading ? (
            <>
              <span className="animate-spin mr-2">◌</span>
              Génération...
            </>
          ) : isSuccess ? (
            "Régénérer mon code QR"
          ) : (
            "Générer mon badge QR"
          )}
        </Button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-100 rounded-lg">
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {isSuccess && (
        <div className="p-3 bg-green-50 border border-green-100 rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-1">
          <div className="mt-0.5 text-green-600">✓</div>
          <p className="text-xs text-green-700">
            Votre badge QR a été généré et sauvegardé en base de données avec succès.
          </p>
        </div>
      )}

      {qrDataUrl && (
        <div className="space-y-4 p-4 border rounded-xl bg-white shadow-sm animate-in zoom-in-95">
          <div className="relative group">
            <img
              src={qrDataUrl}
              id="qr-image-element"
              alt="Votre code QR personnel"
              className="mx-auto w-48 h-48 group-hover:opacity-90 transition-opacity"
            />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <span className="bg-black/50 text-white text-[10px] px-2 py-1 rounded-full backdrop-blur-sm">
                Badge {user?.role || 'Utilisateur'}
              </span>
            </div>
          </div>
          
          <div className="space-y-2">
            <Button
              asChild
              className="w-full flex items-center justify-center gap-2 py-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold shadow-md shadow-indigo-100 transition-all active:scale-[0.98]"
            >
              <a
                href={qrDataUrl}
                download={`badge-qr-${(user?.role || 'user').toLowerCase()}-${user?.fullName?.replace(/\s+/g, '-').toLowerCase() || 'id'}.png`}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                </svg>
                TÉLÉCHARGER MON BADGE (IMAGE PNG)
              </a>
            </Button>
            <p className="text-[10px] text-center text-slate-400 italic">
              Enregistrez cette image sur votre téléphone ou ordinateur pour scanner lors de la connexion.
            </p>
          </div>
        </div>
      )}

      {!qrDataUrl && !isLoading && (
        <p className="text-xs text-muted-foreground leading-relaxed">
          Générez un badge QR unique pour vous connecter instantanément sans clavier.
          Le code sera stocké de manière sécurisée dans la base PostgreSQL.
        </p>
      )}
    </div>
  );
}

