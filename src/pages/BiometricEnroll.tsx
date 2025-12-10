import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EnrollmentFlow } from '@/components/biometric/EnrollmentFlow';
import { useAuth } from '@/contexts/AuthContext';

export default function BiometricEnroll() {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    // If no user in context, redirect to register
    if (!user) {
      navigate('/register', { replace: true });
    }
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 py-12 px-4">
      <EnrollmentFlow />
    </div>
  );
}
