import { useEffect } from "react";
import { useCameraStream } from "@/hooks/useCameraStream";

interface CameraPanelProps {
  onStreamReady?: (videoElement: HTMLVideoElement) => void;
  onError?: (error: string) => void;
  overlayText?: string;
  showFaceGuide?: boolean;
  autoStart?: boolean;
}

export function CameraPanel({
  onStreamReady,
  onError,
  overlayText,
  showFaceGuide = false,
  autoStart = true,
}: CameraPanelProps) {
  const { videoRef, isStreaming, error, startCamera, stopCamera } =
    useCameraStream();

  useEffect(() => {
    if (autoStart) {
      void startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [autoStart, startCamera, stopCamera]);

  useEffect(() => {
    if (isStreaming && videoRef.current && onStreamReady) {
      onStreamReady(videoRef.current);
    }
  }, [isStreaming, onStreamReady, videoRef]);

  useEffect(() => {
    if (error && onError) {
      onError(error);
    }
  }, [error, onError]);

  return (
    <div className="relative w-full">
      <video
        ref={videoRef}
        className="w-full rounded-xl bg-slate-900 min-h-[240px] object-cover transform -scale-x-100"
        muted
        playsInline
      />

      {showFaceGuide && isStreaming && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-52 w-40 rounded-full border-2 border-primary/80" />
        </div>
      )}

      {overlayText && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-4 py-1 text-xs text-white">
          {overlayText}
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-900/90 p-4 text-center">
          <div>
            <p className="mb-2 text-sm text-red-400">{error}</p>
            <button
              type="button"
              onClick={() => {
                void startCamera();
              }}
              className="mt-1 rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              Réessayer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

