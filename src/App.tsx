import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import BiometricLogin from "./pages/BiometricLogin";
import BiometricEnroll from "./pages/BiometricEnroll";
import BiometricVerify from "./pages/BiometricVerify";
import StudentDashboard from "./pages/student/StudentDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import LiveAttendance from "./pages/admin/LiveAttendance";
import FacultyDashboard from "./pages/dashboard/FacultyDashboard";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/biometric-login" element={<BiometricLogin />} />

            {/* Protected biometric routes */}
            <Route
              path="/biometric-enroll"
              element={
                <ProtectedRoute>
                  <BiometricEnroll />
                </ProtectedRoute>
              }
            />
            <Route
              path="/biometric-verify"
              element={
                <ProtectedRoute>
                  <BiometricVerify />
                </ProtectedRoute>
              }
            />

            {/* Protected role-based dashboards */}
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute requiredRole="student">
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/live-attendance"
              element={
                <ProtectedRoute requiredRole="admin">
                  <LiveAttendance />
                </ProtectedRoute>
              }
            />

            <Route
              path="/faculty/dashboard"
              element={
                <ProtectedRoute requiredRole="faculty">
                  <FacultyDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* Fallback - redirect to login */}
            <Route path="/dashboard" element={<Navigate to="/login" replace />} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
