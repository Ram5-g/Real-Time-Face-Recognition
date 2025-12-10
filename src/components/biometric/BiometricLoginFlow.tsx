import { useState } from "react";
import { Shield, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { CameraCapture } from "./CameraCapture";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { User } from "@/lib/types";

type Step = "front" | "side" | "verifying" | "result";

interface BiometricLoginFlowProps {
  onSuccess: (payload: { user: User; similarity: number; details?: string }) => void;
  onFallback: () => void;
}

export function BiometricLoginFlow({ onSuccess, onFallback }: BiometricLoginFlowProps) {
  const { loginWithBiometric } = useAuth();
  const [step, setStep] = useState<Step>("front");
  const [frontImage, setFrontImage] = useState<string>("");
  const [sideImage, setSideImage] = useState<string>("");
  const [result, setResult] = useState<{
    success: boolean;
    similarity: number;
    details?: string;
    message?: string;
    user?: User;
  } | null>(null);

  const handleFrontCapture = (imageUrl: string) => {
    setFrontImage(imageUrl);
    setStep("side");
  };

  const handleSideCapture = async (imageUrl: string) => {
    setSideImage(imageUrl);
    setStep("verifying");

    try {
      const response = await loginWithBiometric(frontImage, imageUrl);
      setResult({
        success: true,
        similarity: response.similarity,
        details: response.details,
        user: response.user,
      });
      setStep("result");

      setTimeout(() => onSuccess(response), 1000);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not verify biometric login.";
      setResult({
        success: false,
        similarity: 0,
        message,
      });
      setStep("result");
    }
  };

  const progress = (() => {
    switch (step) {
      case "front":
        return 25;
      case "side":
        return 50;
      case "verifying":
        return 75;
      case "result":
        return 100;
      default:
        return 0;
    }
  })();

  return (
    <div className="max-w-3xl mx-auto">
      <Progress value={progress} className="mb-8" />

      {step === "front" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Biometric Login
            </CardTitle>
            <CardDescription>
              Position your face in the oval and look directly at the camera to begin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CameraCapture mode="front" onCapture={handleFrontCapture} onCancel={onFallback} />
          </CardContent>
        </Card>
      )}

      {step === "side" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-accent" />
              Side View Capture
            </CardTitle>
            <CardDescription>
              Turn your head 45° to the right to complete biometric matching.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CameraCapture
              mode="side"
              onCapture={handleSideCapture}
              onCancel={() => setStep("front")}
            />
          </CardContent>
        </Card>
      )}

      {step === "verifying" && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 space-y-4">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Verifying identity...</h3>
              <p className="text-muted-foreground">
                Matching your biometric signature with enrolled users.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "result" && result && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 space-y-6">
            {result.success ? (
              <>
                <CheckCircle2 className="w-16 h-16 text-camera-success" />
                <div className="text-center space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Welcome back{result.user?.name ? `, ${result.user.name}` : ""}!</h3>
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <Badge variant="default" className="text-lg px-4 py-1">
                        {(result.similarity * 100).toFixed(1)}% Match
                      </Badge>
                    </div>
                    {result.details && (
                      <p className="text-muted-foreground">{result.details}</p>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Redirecting to your dashboard...
                  </p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="w-16 h-16 text-destructive" />
                <div className="text-center space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Biometric Login Failed</h3>
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <Badge variant="destructive" className="text-lg px-4 py-1">
                        {(result.similarity * 100).toFixed(1)}% Match
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {result.message ||
                        "We couldn’t confirm your identity. Please try again or use another method."}
                    </p>
                  </div>

                  <Alert>
                    <AlertDescription>
                      Ensure good lighting, face the camera directly, and remove obstructions.
                    </AlertDescription>
                  </Alert>

                  <div className="flex gap-3 pt-2">
                    <Button onClick={() => setStep("front")} variant="outline">
                      Try Again
                    </Button>
                    <Button onClick={onFallback}>Use Password Login</Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}






