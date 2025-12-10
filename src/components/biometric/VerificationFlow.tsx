import { useState } from 'react';
import { Shield, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { CameraCapture } from './CameraCapture';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { VerificationResult } from '@/lib/types';
import { verifyBiometric } from '@/lib/biometric-api';

interface VerificationFlowProps {
  userId: string;
  onVerified: (result: VerificationResult) => void;
  onFallback: () => void;
}

type VerificationStep = 'front-capture' | 'side-capture' | 'verifying' | 'result';

const MATCH_THRESHOLD = 0.6;

export function VerificationFlow({ userId, onVerified, onFallback }: VerificationFlowProps) {
  const [step, setStep] = useState<VerificationStep>('front-capture');
  const [frontImage, setFrontImage] = useState<string>('');
  const [sideImage, setSideImage] = useState<string>('');
  const [result, setResult] = useState<VerificationResult | null>(null);

  const handleFrontCapture = (imageUrl: string) => {
    setFrontImage(imageUrl);
    setStep('side-capture');
  };

  const handleSideCapture = async (imageUrl: string) => {
    setSideImage(imageUrl);
    setStep('verifying');

    try {
      const verificationResult = await verifyBiometric(userId, frontImage, imageUrl);
      setResult(verificationResult);
      setStep('result');

      if (verificationResult.success) {
        setTimeout(() => {
          onVerified(verificationResult);
        }, 2000);
      }
    } catch (err) {
      console.error('Verification error:', err);
      setResult({
        success: false,
        similarity: 0,
        timestamp: new Date(),
        userId,
        message: 'Unable to verify biometric data. Please try again.',
        threshold: MATCH_THRESHOLD,
      });
      setStep('result');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Progress 
        value={
          step === 'front-capture' ? 25 : 
          step === 'side-capture' ? 50 : 
          step === 'verifying' ? 75 : 100
        } 
        className="mb-8" 
      />

      {step === 'front-capture' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-student" />
              Biometric Verification
            </CardTitle>
            <CardDescription>
              Position your face in the oval for verification
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CameraCapture
              mode="front"
              onCapture={handleFrontCapture}
              onCancel={onFallback}
              autoCapture
            />
          </CardContent>
        </Card>
      )}

      {step === 'side-capture' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-accent" />
              Side View Verification
            </CardTitle>
            <CardDescription>
              Turn your head 45° to the right
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CameraCapture
              mode="side"
              onCapture={handleSideCapture}
              onCancel={() => setStep('front-capture')}
              autoCapture
            />
          </CardContent>
        </Card>
      )}

      {step === 'verifying' && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 space-y-4">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Verifying Identity...</h3>
              <p className="text-muted-foreground">
                Comparing your biometric signature
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 'result' && result && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 space-y-6">
            {result.success ? (
              <>
                <CheckCircle2 className="w-16 h-16 text-camera-success" />
                <div className="text-center">
                  <h3 className="text-2xl font-bold mb-2">Verification Successful!</h3>
                  <div className="flex items-center justify-center gap-2 mb-4">
                    <Badge variant="default" className="text-lg px-4 py-1">
                      {(result.similarity * 100).toFixed(1)}% Match
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    Identity verified. Redirecting to dashboard...
                  </p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="w-16 h-16 text-destructive" />
                <div className="text-center space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Verification Failed</h3>
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <Badge variant="destructive" className="text-lg px-4 py-1">
                        {(result.similarity * 100).toFixed(1)}% Match
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">
                      The similarity score is below the required threshold of{' '}
                      {Math.round((result.threshold ?? MATCH_THRESHOLD) * 100)}%
                    </p>
                  </div>

                  <Alert>
                    <AlertDescription>
                      For security reasons, you can use an alternative authentication method
                    </AlertDescription>
                  </Alert>

                  <div className="flex gap-3 pt-2">
                    <Button onClick={() => setStep('front-capture')} variant="outline">
                      Try Again
                    </Button>
                    <Button onClick={onFallback}>
                      Use OTP / Manual Login
                    </Button>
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
