import { useNavigate } from 'react-router-dom';
import { VerificationFlow } from '@/components/biometric/VerificationFlow';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { VerificationResult } from '@/lib/types';

export default function BiometricVerify() {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    // If no user in context, redirect to login
    if (!user) {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  const handleVerified = (result: VerificationResult) => {
    if (user) {
      navigate(`/${user.role}/dashboard`, { replace: true });
    }
  };

  const handleFallback = () => {
    navigate('/login', { replace: true });
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 py-12 px-4">
      <VerificationFlow
        userId={user.id}
        onVerified={handleVerified}
        onFallback={handleFallback}
      />
    </div>
  );
}
