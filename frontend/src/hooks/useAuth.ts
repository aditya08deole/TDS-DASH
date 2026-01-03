// Firebase Authentication Hook
// Manages user authentication state and provides auth methods

import { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
  UserCredential
} from 'firebase/auth';
import { auth } from '../lib/firebase';

export interface AuthUser {
  uid: string;
  email: string | null;
  role?: string;
  token?: string;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Subscribe to auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Get ID token for API calls
        const token = await firebaseUser.getIdToken();
        
        // Fetch user role from backend
        const role = await fetchUserRole(token);
        
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          role,
          token
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string): Promise<void> => {
    try {
      setError(null);
      const credential: UserCredential = await signInWithEmailAndPassword(auth, email, password);
      const token = await credential.user.getIdToken();
      
      // Fetch user role
      const role = await fetchUserRole(token);
      
      setUser({
        uid: credential.user.uid,
        email: credential.user.email,
        role,
        token
      });
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
      throw err;
    }
  };

  const signUp = async (email: string, password: string): Promise<void> => {
    try {
      setError(null);
      const credential: UserCredential = await createUserWithEmailAndPassword(auth, email, password);
      const token = await credential.user.getIdToken();
      
      // Create user profile in backend
      await createUserProfile(token);
      
      setUser({
        uid: credential.user.uid,
        email: credential.user.email,
        role: 'viewer',
        token
      });
    } catch (err: any) {
      setError(err.message || 'Sign up failed');
      throw err;
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      setError(null);
      await firebaseSignOut(auth);
      setUser(null);
    } catch (err: any) {
      setError(err.message || 'Sign out failed');
      throw err;
    }
  };

  const refreshToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    
    try {
      const token = await auth.currentUser.getIdToken(true);
      if (user) {
        setUser({ ...user, token });
      }
      return token;
    } catch (err) {
      console.error('Token refresh failed:', err);
      return null;
    }
  };

  return {
    user,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    refreshToken,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin'
  };
}

// Helper function to fetch user role from backend
async function fetchUserRole(token: string): Promise<string> {
  try {
    const apiUrl = import.meta.env.VITE_API_URL || '/api';
    const response = await fetch(`${apiUrl}/users`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      return 'viewer';
    }
    
    const data = await response.json();
    return data.user?.role || 'viewer';
  } catch (err) {
    console.error('Failed to fetch user role:', err);
    return 'viewer';
  }
}

// Helper function to create user profile
async function createUserProfile(token: string): Promise<void> {
  try {
    const apiUrl = import.meta.env.VITE_API_URL || '/api';
    await fetch(`${apiUrl}/users`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
  } catch (err) {
    console.error('Failed to create user profile:', err);
  }
}
