import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { CameraPanel } from "@/components/camera/CameraPanel";

type Step = "idle" | "loading-models" | "camera" | "capturing" | "sending" | "done" | "error";
type FaceApiModule = typeof import("@vladmandic/face-api");

export function FaceEnroll() {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const modelsLoadedRef = useRef(false);
  const detectingRef = useRef(false);
  const faceApiRef = useRef<FaceApiModule | null>(null);

  useEffect(() => {
    return () => {
      detectingRef.current = false;
    };
  }, []);

  const getFaceApi = async () => {
    if (faceApiRef.current) return faceApiRef.current;
    const module = await import("@vladmandic/face-api");
    faceApiRef.current = module;
    return module;
  };

  const loadModels = async () => {
    if (modelsLoadedRef.current) return;
    setStep("loading-models");
    setMessage("Chargement des modèles de vision...");
    const faceapi = await getFaceApi();
    await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
    await faceapi.nets.faceLandmark68TinyNet.loadFromUri("/models");
    await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
    modelsLoadedRef.current = true;
  };

  const start = async () => {
    if (!user?.id) {
      setError("Utilisateur non identifié");
      return;
    }
    try {
      setError(null);
      await loadModels();
      setStep("camera");
      setMessage("Placez votre visage dans le cadre et regardez la caméra.");
      detectingRef.current = true;
    } catch (e: any) {
      setStep("error");
      setError(e?.message || "Erreur lors du chargement des modèles");
    }
  };

  const handleStreamReady = (videoEl: HTMLVideoElement) => {
    videoRef.current = videoEl;
    void detectLoop();
  };

  const detectLoop = async () => {
    const video = videoRef.current;
    if (!video || !detectingRef.current) return;

    try {
      const faceapi = await getFaceApi();
      const detection = await faceapi
        .detectSingleFace(
          video,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })
        )
        .withFaceLandmarks(true)
        .withFaceDescriptor();

      if (detection) {
        detectingRef.current = false;
        setStep("capturing");
        setMessage("Visage détecté, enregistrement en cours...");
        const descriptor = Array.from(detection.descriptor);
        await sendDescriptor(descriptor);
        return;
      }
    } catch (e) {
      // on ignore et on réessaie
    }

    setTimeout(detectLoop, 250);
  };

  const sendDescriptor = async (descriptor: number[]) => {
    if (!user?.id) return;
    setStep("sending");
    try {
      const res = await fetch("/api/auth/face/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          descriptor,
          identifier: user.id,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Erreur lors de l'enregistrement du visage");
      }
      setStep("done");
      setMessage("Votre profil facial est maintenant enregistré pour les prochaines connexions.");
    } catch (e: any) {
      setStep("error");
      setError(e?.message || "Erreur lors de l'enregistrement du visage");
    }
  };

  return (
    <div className="space-y-3">
      {step === "idle" && (
        <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={start}>
          Enregistrer mon Face ID
        </Button>
      )}

      {step === "loading-models" && (
        <p className="text-xs text-muted-foreground">{message}</p>
      )}

      {step === "camera" && (
        <CameraPanel
          onStreamReady={handleStreamReady}
          overlayText={message || undefined}
          showFaceGuide
        />
      )}

      {step === "capturing" && (
        <p className="text-xs text-primary">
          {message || "Traitement du visage, merci de patienter..."}
        </p>
      )}

      {step === "sending" && (
        <p className="text-xs text-primary">
          Envoi sécurisé de votre descripteur facial...
        </p>
      )}

      {step === "done" && (
        <p className="text-xs text-green-700">
          {message}
        </p>
      )}

      {step === "error" && error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      <p className="text-xs text-muted-foreground">
        Cette action associe un descripteur facial calculé par IA à votre compte dans la base
        PostgreSQL. Les prochaines connexions pourront utiliser ce Face ID.
      </p>
    </div>
  );
}

