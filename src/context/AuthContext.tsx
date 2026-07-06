import React, { createContext, useContext, useEffect, useState } from "react";
import { 
  User, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from "firebase/auth";
import { auth, googleProvider } from "../config/firebase";

interface AuthContextValue {
  user: User | null;
  uid: string | null;
  isDemo: boolean;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signupWithEmail: (email: string, pass: string) => Promise<void>;
  loginAsDemo: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Auth is unavailable when Firebase env vars aren't configured.
    if (!auth) {
      setIsLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setIsDemo(false);
      }
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);

  const ensureAuth = () => {
    if (!auth) {
      throw new Error(
        "Authentication is not configured. Set the VITE_FIREBASE_* environment variables to enable sign-in."
      );
    }
    return auth;
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(ensureAuth(), googleProvider);
  };

  const loginWithEmail = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(ensureAuth(), email, pass);
  };

  const signupWithEmail = async (email: string, pass: string) => {
    await createUserWithEmailAndPassword(ensureAuth(), email, pass);
  };

  const loginAsDemo = () => {
    setIsDemo(true);
    setUser(null);
  };

  const logout = async () => {
    if (isDemo) {
      setIsDemo(false);
    } else if (auth) {
      await signOut(auth);
    }
  };

  const uid = user ? user.uid : (isDemo ? "user123" : null);

  return (
    <AuthContext.Provider value={{
      user,
      uid,
      isDemo,
      isLoading,
      signInWithGoogle,
      loginWithEmail,
      signupWithEmail,
      loginAsDemo,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}
