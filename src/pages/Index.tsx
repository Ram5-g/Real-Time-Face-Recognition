import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Shield, Camera, Users, TrendingUp } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center space-y-6 max-w-3xl mx-auto">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-primary/10 rounded-2xl">
              <Shield className="w-16 h-16 text-primary" />
            </div>
          </div>
          
          <h1 className="text-5xl font-bold tracking-tight">
            Smart Attendance System
          </h1>
          
          <p className="text-xl text-muted-foreground">
            Secure, Fast, and Reliable Biometric Attendance Tracking
          </p>

          <div className="flex gap-4 justify-center pt-6">
            <Button size="lg" onClick={() => navigate("/register")}>
              Get Started
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/login")}>
              Sign In
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="p-6 rounded-xl border bg-card shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-student/10 rounded-lg flex items-center justify-center mb-4">
              <Camera className="w-6 h-6 text-student" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Biometric Security</h3>
            <p className="text-muted-foreground">
              Advanced facial recognition with dual-view capture for maximum security and accuracy
            </p>
          </div>

          <div className="p-6 rounded-xl border bg-card shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-accent" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Real-Time Tracking</h3>
            <p className="text-muted-foreground">
              Instant verification and attendance logging with live updates and notifications
            </p>
          </div>

          <div className="p-6 rounded-xl border bg-card shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Multi-Role Access</h3>
            <p className="text-muted-foreground">
              Customized dashboards for students, parents, faculty, and administrators
            </p>
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="mt-16 p-6 rounded-xl border bg-muted/50 max-w-2xl mx-auto">
          <h3 className="font-semibold mb-2 flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Your Privacy Matters
          </h3>
          <p className="text-sm text-muted-foreground">
            We use industry-standard encryption to protect your biometric data. 
            Your facial signatures are stored securely and never shared with third parties. 
            You can opt-out at any time and use alternative authentication methods.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Index;
