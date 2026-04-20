import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CameraPanel } from "@/components/camera/CameraPanel";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import apiClient from "@/services/api/config";

type Step = "idle" | "loading-models" | "camera" | "processing" | "error";
type FaceApiModule = typeof import("@vladmandic/face-api");

export function FaceLogin() {
  const { authenticateFromToken } = useAuth();
  const navigate = useNavigate();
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
    try {
      setError(null);
      await loadModels();
      setStep("camera");
      setMessage("Regardez la caméra pour vous connecter.");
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
        setStep("processing");
        setMessage("Identification en cours...");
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
    try {
      const data = await apiClient<{
        token?: string;
        accessToken?: string;
        jwt?: string;
        user?: any;
        data?: { user?: any };
        needsIdentifier?: boolean;
        mode?: string;
        error?: string;
        message?: string;
      }>("/auth/face/login-or-onboard", {
        method: "POST",
        includeAuth: false,
        body: { descriptor },
      });

      const token = data.token || data.accessToken || data.jwt;
      const user = data.user || data.data?.user;

      if (token && user) {
        authenticateFromToken(token, user);
        navigate("/", { replace: true });
        return;
      }

      if (data.needsIdentifier || data.mode === "needs_identifier") {
        setMessage(
          "Visage non reconnu. Enregistrez d'abord votre Face ID depuis votre profil."
        );
        setStep("error");
        return;
      }

      throw new Error(data.error || data.message || "Réponse backend invalide");
    } catch (e: any) {
      setStep("error");
      setError(e?.message || "Erreur biométrique");
    }
  };

  return (
    <div className="space-y-2">
      {step === "idle" && (
        <Button
          type="button"
          variant="outline"
          className="w-full h-12 rounded-lg border-primary/30 font-semibold text-foreground hover:bg-primary/5"
          onClick={start}
        >
          Connexion par reconnaissance faciale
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

      {step === "processing" && (
        <p className="text-sm font-medium text-primary">
          {message || "Traitement du visage en cours…"}
        </p>
      )}

      {step === "error" && error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      <p className="text-xs text-muted-foreground leading-relaxed">
        La caméra est utilisée uniquement pour calculer un descripteur facial chiffré côté
        navigateur et l&apos;envoyer au service d&apos;authentification sécurisé. Enregistrez
        d&apos;abord votre Face ID depuis votre profil si nécessaire.
      </p>
    </div>
  );
}

