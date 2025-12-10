import { useEffect, useRef, useState } from "react";
import {
  Shield,
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { CameraCapture } from "./CameraCapture";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { BiometricCapture } from "@/lib/types";
import { useNavigate } from "react-router-dom";
import { fetchEnrollment, startEnrollment } from "@/lib/biometric-api";

type EnrollmentStep =
  | "consent"
  | "front-capture"
  | "side-capture"
  | "uploading"
  | "training"
  | "complete"
  | "error";

export function EnrollmentFlow() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<EnrollmentStep>("consent");
  const [frontCapture, setFrontCapture] = useState<BiometricCapture | null>(
    null
  );
  const [sideCapture, setSideCapture] = useState<BiometricCapture | null>(null);
  const [enrollmentId, setEnrollmentId] = useState<string>("");
  const [error, setError] = useState<string>("");
  const pollingRef = useRef<number | null>(null);

  const handleConsent = () => {
    setStep("front-capture");
  };

  const handleFrontCapture = (imageUrl: string) => {
    const capture: BiometricCapture = {
      mode: "front",
      imageUrl,
      timestamp: new Date().toISOString(),
    };
    setFrontCapture(capture);
    setStep("side-capture");
  };

  const handleSideCapture = async (imageUrl: string) => {
    const capture: BiometricCapture = {
      mode: "side",
      imageUrl,
      timestamp: new Date().toISOString(),
    };
    setSideCapture(capture);
    setStep("uploading");

    if (!user || !frontCapture) {
      setError("Missing user or front capture data");
      setStep("error");
      return;
    }

    try {
      const result = await startEnrollment(frontCapture, capture);
      setEnrollmentId(result.enrollmentId);
      updateUser({
        enrollmentId: result.enrollmentId,
        enrollmentStatus: "training",
        biometricEnabled: false,
      });
      setStep("training");
    } catch (error) {
      console.error("Enrollment error:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to submit enrollment. Please try again.";
      setError(message);
      setStep("error");
    }
  };

  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        window.clearInterval(pollingRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (step !== "training") {
      return;
    }

    const pollStatus = async () => {
      try {
        const enrollment = await fetchEnrollment();

        if (enrollment.enrollmentId) {
          setEnrollmentId(enrollment.enrollmentId);
        }

        if (enrollment.status === "completed") {
          if (pollingRef.current) {
            window.clearInterval(pollingRef.current);
            pollingRef.current = null;
          }

          updateUser({
            enrollmentId: enrollment.enrollmentId,
            enrollmentStatus: "completed",
            biometricEnabled: true,
          });
          setStep("complete");
        }
      } catch (error) {
        console.error("Failed to fetch enrollment status", error);
      }
    };

    pollStatus();
    pollingRef.current = window.setInterval(pollStatus, 1500);
  }, [step, updateUser]);

  const handleFinish = () => {
    navigate(`/${user?.role}/dashboard`, { replace: true });
  };

  const getProgress = () => {
    const steps = {
      consent: 0,
      "front-capture": 25,
      "side-capture": 50,
      uploading: 75,
      training: 85,
      complete: 100,
      error: 0,
    };
    return steps[step] || 0;
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Progress value={getProgress()} className="mb-8" />

      {step === "consent" && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Shield className="w-8 h-8 text-primary" />
              <CardTitle>Biometric Enrollment</CardTitle>
            </div>
            <CardDescription>
              Secure your account with facial recognition
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <Shield className="w-4 h-4" />
              <AlertDescription>
                We respect your privacy. Your biometric data is encrypted and
                stored securely.
              </AlertDescription>
            </Alert>

            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                <strong>What we'll do:</strong>
              </p>
              <ul className="list-disc list-inside space-y-2 ml-2">
                <li>Capture two photos: front view and 45° side view</li>
                <li>
                  Create a unique biometric signature (not the photos
                  themselves)
                </li>
                <li>Use this signature for quick, secure login verification</li>
                <li>
                  You can opt-out anytime and use alternative login methods
                </li>
              </ul>

              <p className="mt-4">
                <a href="#" className="text-primary underline">
                  Learn more about how your images are used
                </a>
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button onClick={handleConsent} className="flex-1">
                I Consent - Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "front-capture" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-student" />
              Step 1: Front View Photo
            </CardTitle>
            <CardDescription>
              Position your face in the oval and look directly at the camera
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CameraCapture
              mode="front"
              onCapture={handleFrontCapture}
              onCancel={() => setStep("consent")}
            />
          </CardContent>
        </Card>
      )}

      {step === "side-capture" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-accent" />
              Step 2: Side View Photo
            </CardTitle>
            <CardDescription>
              Turn your head 45° to the right and hold steady
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CameraCapture
              mode="side"
              onCapture={handleSideCapture}
              onCancel={() => setStep("front-capture")}
            />
          </CardContent>
        </Card>
      )}

      {(step === "uploading" || step === "training") && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 space-y-4">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">
                {step === "uploading"
                  ? "Uploading Photos..."
                  : "Training Your Model..."}
              </h3>
              <p className="text-muted-foreground">
                {step === "uploading"
                  ? "Securely uploading your biometric data"
                  : "Creating your unique biometric signature. This may take a few seconds."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "complete" && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 space-y-4">
            <CheckCircle2 className="w-16 h-16 text-camera-success" />
            <div className="text-center">
              <h3 className="text-2xl font-bold mb-2">Enrollment Complete!</h3>
              <p className="text-muted-foreground mb-6">
                Your biometric authentication is now active. You can use facial
                recognition for quick login.
              </p>
              <Button onClick={handleFinish} size="lg">
                Continue to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "error" && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 space-y-4">
            <AlertCircle className="w-16 h-16 text-destructive" />
            <div className="text-center">
              <h3 className="text-2xl font-bold mb-2">Enrollment Failed</h3>
              <p className="text-muted-foreground mb-6">{error}</p>
              <div className="flex gap-3">
                <Button onClick={() => navigate(-1)} variant="outline">
                  Go Back
                </Button>
                <Button onClick={() => setStep("consent")}>Try Again</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
