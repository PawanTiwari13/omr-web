'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from './types';
import { API_BASE } from './api';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  rollNumber?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  updateUser: (updatedUser: User, nextToken?: string) => void;
  quickLogin: (role: UserRole, email?: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('omr_token');
    const savedUser = localStorage.getItem('omr_user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      try {
        setUser(JSON.parse(savedUser));
      } catch (_) {}
    }
    setIsLoading(false);
  }, []);

  const persistSession = (data: { token: string; user: User }) => {
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('omr_token', data.token);
    localStorage.setItem('omr_user', JSON.stringify(data.user));
    return data.user;
  };

  const loginWithCredentials = async (email: string, password: string = 'password123'): Promise<User> => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    });

    if (!res.ok) {
      let msg = 'Invalid email or password';
      try {
        const err = await res.json();
        msg = Array.isArray(err.message) ? err.message[0] : err.message || msg;
      } catch (_) {}
      throw new Error(msg);
    }

    const data = await res.json();
    return persistSession(data);
  };

  const registerAccount = async (payload: RegisterPayload): Promise<User> => {
    const body: Record<string, string> = {
      name: payload.name.trim(),
      email: payload.email.trim(),
      password: payload.password,
      role: payload.role,
    };
    if (payload.role === 'STUDENT' && payload.rollNumber?.trim()) {
      body.rollNumber = payload.rollNumber.trim();
    }

    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      let msg = 'Registration failed';
      try {
        const err = await res.json();
        msg = Array.isArray(err.message) ? err.message[0] : err.message || msg;
      } catch (_) {}
      throw new Error(msg);
    }

    const data = await res.json();
    return persistSession(data);
  };

  const updateUser = (updatedUser: User, nextToken?: string) => {
    setUser(updatedUser);
    localStorage.setItem('omr_user', JSON.stringify(updatedUser));
    if (nextToken) {
      setToken(nextToken);
      localStorage.setItem('omr_token', nextToken);
    }
  };

  const quickLogin = async (role: UserRole, email?: string): Promise<User> => {
    const targetEmail = email || (role === 'INSTRUCTOR' ? 'instructor@omr.edu' : 'student1@omr.edu');
    return loginWithCredentials(targetEmail, 'password123');
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('omr_token');
    localStorage.removeItem('omr_user');
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login: loginWithCredentials,
        register: registerAccount,
        updateUser,
        quickLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
