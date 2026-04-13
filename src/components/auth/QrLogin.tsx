import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { useAuth } from '@/contexts/AuthContext';
import { API_URL } from '@/config/constants';

interface Props {
  onSuccess?: () => void;
  autoStart?: boolean;
}

export function QrLogin({ onSuccess, autoStart = true }: Props) {
  const [mode, setMode] = useState<'idle' | 'scanning' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const cameraRef = useRef<Html5Qrcode | null>(null);
  const isProcessingRef = useRef(false);
  const isInitializingRef = useRef(false);
  const { authenticateFromToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (autoStart) {
      startScanner();
    }
    return () => { 
      stopCamera(); 
    };
  }, [autoStart]);

  const stopCamera = async () => {
    isInitializingRef.current = false;
    if (cameraRef.current) {
      try {
        if (cameraRef.current.isScanning) {
          await cameraRef.current.stop();
        }
      } catch (e) {
        console.warn('Error stopping camera:', e);
      }
      try {
        cameraRef.current.clear();
      } catch (e) {
        console.warn('Error clearing scanner container:', e);
      }
      cameraRef.current = null;
    }
    // Nettoyage manuel du DOM (garantie anti-duplication)
    const container = document.getElementById('qr-box');
    if (container) {
      container.innerHTML = '';
      container.removeAttribute('style');
    }
  };

  const startScanner = async () => {
    if (isInitializingRef.current || cameraRef.current?.isScanning) return;
    isInitializingRef.current = true;
    
    setMode('scanning');
    isProcessingRef.current = false;
    setMessage('');

    // Attendre que le DOM soit rendu (indispensable pour React)
    await new Promise((resolve) => setTimeout(resolve, 150));

    const container = document.getElementById('qr-box');
    if (!container) {
      setMode('error');
      setMessage('Zone caméra introuvable');
      isInitializingRef.current = false;
      return;
    }

    // Reset du container avant création
    container.innerHTML = '';
    
    try {
      const qr = new Html5Qrcode('qr-box');
      cameraRef.current = qr;

      await qr.start(
        { facingMode: 'user' },
        { 
          fps: 25, 
          qrbox: { width: 280, height: 280 },
          aspectRatio: 1.0
        },
        async (decoded) => {
          if (isProcessingRef.current) return;
          isProcessingRef.current = true;
          setMessage('Badge détecté !');
          await stopCamera();
          setMode('loading');
          await handleLogin(decoded.trim());
        },
        () => {}
      );
    } catch (err: any) {
      console.error('QR Scanner Error:', err);
      if (mode === 'scanning') {
        setMode('error');
        setMessage(
          err?.message?.includes('Permission') || err?.message?.includes('NotAllowed')
            ? 'Accès caméra refusé'
            : `Erreur caméra: ${err?.message}`
        );
      }
    } finally {
      isInitializingRef.current = false;
    }
  };

  const handleLogin = async (qrToken: string) => {
    try {
      const res = await fetch(`${API_URL}/auth/qr/login-or-onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: qrToken }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'QR non reconnu');

      const token = data.token || data.accessToken;
      const user = data.user;
      if (!token || !user) throw new Error('Réponse serveur invalide');

      authenticateFromToken(token, user);
      setMode('success');
      setMessage(`Bienvenue ${user.fullName || user.full_name} 👋`);

      setTimeout(() => {
        const role = (user.role || '').toLowerCase();
        navigate(
          role.includes('admin') || role.includes('super') ? '/admin/dashboard'
          : role.includes('sup') ? '/supervisor/dashboard'
          : role.includes('qc')  ? '/qc/dashboard'
          : role.includes('rp')  ? '/rp/dashboard'
          : '/ta/dashboard'
        );
        onSuccess?.();
      }, 600);

    } catch (err: any) {
      setMode('error');
      setMessage(err.message);
    }
  };

  return (
    <div className="w-full">

      {mode === 'idle' && (
        <button
          onClick={startScanner}
          className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-primary hover:bg-primary/90 active:scale-[0.98] text-primary-foreground rounded-2xl font-bold text-base transition-all duration-200 shadow-lg shadow-primary/20 border-b-4 border-primary/50"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
            <rect x="3" y="14" width="7" height="7" rx="1.5"/>
            <path d="M14 14h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2z"/>
          </svg>
          Scanner mon Badge QR
        </button>
      )}

      {mode === 'scanning' && (
        <div className="space-y-4 animate-in fade-in zoom-in-95 duration-300 max-w-lg mx-auto bg-white/80 p-6 rounded-[2.5rem] border border-white shadow-2xl shadow-slate-200/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <span className="w-3 h-3 bg-primary rounded-full block animate-pulse" />
                <span className="absolute inset-0 w-3 h-3 bg-primary/70 rounded-full animate-ping opacity-75" />
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Scan en direct
              </span>
            </div>
            <button
              onClick={async () => { await stopCamera(); setMode('idle'); }}
              className="px-3 py-1.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-full border border-slate-100 hover:border-rose-100 shadow-sm transition-all text-[9px] font-black uppercase flex items-center gap-1.5 active:scale-95"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5}>
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
              Abandonner
            </button>
          </div>

          <div className="relative rounded-[2.5rem] overflow-hidden bg-slate-50 border-4 border-white shadow-inner aspect-square max-w-[320px] mx-auto">
            <div className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center p-8">
              <div className="w-full h-full relative">
                <span className="absolute top-0 left-0 w-12 h-12 border-t-8 border-l-8 border-primary/25 rounded-tl-3xl"/>
                <span className="absolute top-0 right-0 w-12 h-12 border-t-8 border-r-8 border-primary/25 rounded-tr-3xl"/>
                <span className="absolute bottom-0 left-0 w-12 h-12 border-b-8 border-l-8 border-primary/25 rounded-bl-3xl"/>
                <span className="absolute bottom-0 right-0 w-12 h-12 border-b-8 border-r-8 border-primary/25 rounded-br-3xl"/>
                <span className="absolute left-4 right-4 h-0.5 bg-primary/40 shadow-[0_0_15px_hsl(var(--primary)/0.35)] animate-[scan_2s_ease-in-out_infinite]" style={{top: '50%'}}/>
              </div>
            </div>
            <div id="qr-box" className="w-full h-full bg-slate-100" />
          </div>

          <div className="text-center space-y-1">
            <p className="text-[10px] uppercase tracking-[0.2em] font-black text-slate-400">
              Prêt pour le scan
            </p>
          </div>
        </div>
      )}

      {mode === 'loading' && (
        <div className="flex flex-col items-center gap-4 py-10 animate-in fade-in zoom-in-95">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-slate-50 border-t-primary animate-spin"/>
          </div>
          <div className="text-center">
            <p className="text-sm font-black text-slate-900 tracking-tight uppercase">Identification...</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Vérification du badge</p>
          </div>
        </div>
      )}

      {mode === 'success' && (
        <div className="flex flex-col items-center gap-3 py-8 bg-emerald-50/50 rounded-[2.5rem] border-2 border-emerald-100/50 animate-in slide-in-from-bottom-2">
          <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center text-white text-3xl shadow-xl shadow-emerald-200 animate-[pop_0.4s_cubic-bezier(.47,1.64,.41,.8)]">
            ✓
          </div>
          <div className="text-center">
            <p className="text-emerald-900 font-black text-lg">{message}</p>
            <p className="text-emerald-600 text-[9px] uppercase font-black tracking-widest">Accès autorisé</p>
          </div>
        </div>
      )}

      {mode === 'error' && (
        <div className="space-y-4 animate-in shake-1">
          <div className="p-4 bg-rose-50/50 border-2 border-rose-100 rounded-[2rem] text-center space-y-1">
            <p className="text-rose-900 font-black text-xs uppercase tracking-tight">Erreur de lecture</p>
            <p className="text-rose-600 text-[10px] font-bold">{message}</p>
          </div>
          <button
            onClick={() => { setMode('idle'); setMessage(''); isProcessingRef.current = false; }}
            className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg active:scale-[0.98]"
          >
            ↩ Réessayer
          </button>
        </div>
      )}

    </div>
  );
}

