import { useState, useRef, useEffect } from 'react';
import { Camera, RotateCcw, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CAPTURE_RESOLUTION, CaptureMode } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface CameraCaptureProps {
  mode: CaptureMode;
  onCapture: (imageUrl: string) => void;
  onCancel?: () => void;
  autoCapture?: boolean;
}

export function CameraCapture({ mode, onCapture, onCancel, autoCapture = false }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (autoCapture && stream && !capturedImage && countdown === 0) {
      // Auto-capture after 3 seconds
      setCountdown(3);
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleCapture();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [autoCapture, stream, capturedImage]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: CAPTURE_RESOLUTION.width,
          height: CAPTURE_RESOLUTION.height,
          facingMode: 'user',
        },
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      console.error('Camera access error:', err);
      setError('Unable to access camera. Please grant camera permissions.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    const imageUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(imageUrl);
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setCountdown(0);
  };

  const handleConfirm = () => {
    if (capturedImage) {
      onCapture(capturedImage);
      stopCamera();
    }
  };

  const instructions = mode === 'front'
    ? 'Face the camera directly with good lighting'
    : 'Turn your head 45° to the right';

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl bg-muted">
        {error ? (
          <div className="flex items-center justify-center h-96 text-destructive p-6 text-center">
            <div>
              <Camera className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{error}</p>
              <Button onClick={startCamera} className="mt-4">
                Try Again
              </Button>
            </div>
          </div>
        ) : capturedImage ? (
          <img src={capturedImage} alt="Captured" className="w-full h-auto" />
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-auto transform scale-x-[-1]"
            />
            {/* Face overlay guide */}
            <div className="absolute inset-0 pointer-events-none">
              <svg className="w-full h-full" viewBox="0 0 640 480">
                {mode === 'front' ? (
                  <ellipse
                    cx="320"
                    cy="240"
                    rx="120"
                    ry="160"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    className="text-camera-overlay"
                    strokeDasharray="10,5"
                  />
                ) : (
                  <ellipse
                    cx="380"
                    cy="240"
                    rx="100"
                    ry="140"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    className="text-camera-overlay"
                    strokeDasharray="10,5"
                    transform="rotate(15 380 240)"
                  />
                )}
              </svg>
            </div>
            {countdown > 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="text-white text-6xl font-bold animate-pulse">
                  {countdown}
                </div>
              </div>
            )}
          </>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="text-center">
        <p className={cn(
          "text-sm font-medium mb-4",
          mode === 'front' ? "text-student" : "text-accent"
        )}>
          {instructions}
        </p>

        <div className="flex gap-3 justify-center">
          {capturedImage ? (
            <>
              <Button onClick={handleRetake} variant="outline" size="lg">
                <RotateCcw className="w-4 h-4 mr-2" />
                Retake
              </Button>
              <Button onClick={handleConfirm} size="lg">
                <Check className="w-4 h-4 mr-2" />
                Use This Photo
              </Button>
            </>
          ) : (
            <>
              {onCancel && (
                <Button onClick={onCancel} variant="outline" size="lg">
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
              )}
              {!autoCapture && (
                <Button onClick={handleCapture} size="lg" disabled={!stream}>
                  <Camera className="w-4 h-4 mr-2" />
                  Capture Photo
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
