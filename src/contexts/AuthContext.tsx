import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "@/lib/types";
import {
  registerUser as registerUserApi,
  loginUser as loginUserApi,
  fetchCurrentUser,
  RegisterPayload,
  biometricLogin,
} from "@/lib/auth-utils";

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  loginWithBiometric: (frontImage: string, sideImage: string) => Promise<{
    user: User;
    similarity: number;
    details?: string;
  }>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_TOKEN_KEY = "authToken";
const AUTH_USER_KEY = "user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem(AUTH_USER_KEY);
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem(AUTH_USER_KEY);
      }
    }

    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    setToken(storedToken);

    fetchCurrentUser(storedToken)
      .then((currentUser) => {
        setUser(currentUser);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(currentUser));
      })
      .catch((error) => {
        console.error("Failed to restore auth session:", error);
        clearSession();
      })
      .finally(() => setIsLoading(false));
  }, []);

  const persistSession = (nextUser: User, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
  };

  const clearSession = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  };

  const login = async (email: string, password: string) => {
    const response = await loginUserApi({ email, password });
    persistSession(response.user, response.token);
    return response.user;
  };

  const register = async (payload: RegisterPayload) => {
    const response = await registerUserApi(payload);
    persistSession(response.user, response.token);
    return response.user;
  };

  const loginWithBiometric = async (frontImage: string, sideImage: string) => {
    const response = await biometricLogin(frontImage, sideImage);
    persistSession(response.user, response.token);
    return {
      user: response.user,
      similarity: response.similarity,
      details: response.details,
    };
  };

  const logout = () => {
    clearSession();
  };

  const updateUser = (updates: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        loginWithBiometric,
        logout,
        updateUser,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
