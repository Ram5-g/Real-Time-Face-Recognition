import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { BiometricLoginFlow } from "@/components/biometric/BiometricLoginFlow";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { User } from "@/lib/types";

export default function BiometricLogin() {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!isLoading && user) {
      navigate(`/${user.role}/dashboard`, { replace: true });
    }
  }, [user, isLoading, navigate]);

  const handleSuccess = (result: { user: User; similarity: number; details?: string }) => {
    toast({
      title: "Biometric login successful",
      description: `Match ${(result.similarity * 100).toFixed(1)}%. Redirecting...`,
    });
    navigate(`/${result.user.role}/dashboard`, { replace: true });
  };

  const handleFallback = () => {
    navigate("/login", { replace: true });
  };

  if (user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 py-12 px-4">
      <BiometricLoginFlow onSuccess={handleSuccess} onFallback={handleFallback} />
    </div>
  );
}

