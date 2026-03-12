import { useRef, useState, useCallback } from "react";

interface UseCameraStreamOptions {
  facingMode?: "user" | "environment";
  width?: number;
  height?: number;
}

interface UseCameraStreamReturn {
  videoRef: React.RefObject<HTMLVideoElement>;
  isStreaming: boolean;
  error: string | null;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
}

export function useCameraStream(
  options: UseCameraStreamOptions = {}
): UseCameraStreamReturn {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(
          "La caméra n'est pas supportée sur ce navigateur ou cet appareil."
        );
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: options.facingMode || "user",
          width: { ideal: options.width || 640 },
          height: { ideal: options.height || 480 },
        },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsStreaming(true);
      }
    } catch (err: any) {
      if (err?.name === "NotAllowedError") {
        setError(
          "Accès caméra refusé. Autorisez la caméra dans les paramètres de votre navigateur."
        );
      } else if (err?.name === "NotFoundError") {
        setError("Aucune caméra détectée sur cet appareil.");
      } else {
        setError(`Erreur caméra : ${err?.message || "inconnue"}`);
      }
    }
  }, [options.facingMode, options.width, options.height]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  }, []);

  return { videoRef, isStreaming, error, startCamera, stopCamera };
}

