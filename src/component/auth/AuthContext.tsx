import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import axios from 'axios';

// Token type definitions
export interface TokenPair {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  tokenType: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  company?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// API Base URL
const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

// Auth Context Interface
interface AuthContextType extends AuthState {
  login: (username: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (username: string, email: string, password: string, company?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  checkAuth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Token storage in memory (NOT localStorage)
let tokenStorage: {
  accessToken: string | null;
  expiresAt: number | null;
} = {
  accessToken: null,
  expiresAt: null,
};

// Check if access token is expired
const isTokenExpired = (): boolean => {
  if (!tokenStorage.expiresAt) return true;
  // Refresh 30 seconds before actual expiration
  return Date.now() >= tokenStorage.expiresAt - 30000;
};

// Get stored access token
const getAccessToken = (): string | null => {
  if (isTokenExpired()) {
    tokenStorage.accessToken = null;
    tokenStorage.expiresAt = null;
    return null;
  }
  return tokenStorage.accessToken;
};

// Set access token
const setAccessToken = (token: string, expiresIn: number): void => {
  tokenStorage.accessToken = token;
  tokenStorage.expiresAt = Date.now() + expiresIn * 1000;
};

// Clear tokens
const clearTokens = (): void => {
  tokenStorage.accessToken = null;
  tokenStorage.expiresAt = null;
};

// Auth Provider Component
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  // Check authentication on mount
  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Login function
  const login = useCallback(async (
    username: string,
    password: string,
    rememberMe?: boolean
  ): Promise<void> => {
    try {
      const response = await axios.post(`${BASE_URL}/api/auth/login`, {
        username,
        password,
        rememberMe,
      }, {
        withCredentials: true, // Allow cookies for refresh token
      });

      const { data } = response;

      if (data.code === 200 && data.data) {
        const { accessToken, expiresIn, user } = data.data;

        // Store access token in memory
        setAccessToken(accessToken, expiresIn);

        // Set user info
        setAuthState({
          user,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        throw new Error(data.message || 'Login failed');
      }
    } catch (error) {
      clearTokens();
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      throw error;
    }
  }, []);

  // Register function
  const register = useCallback(async (
    username: string,
    email: string,
    password: string,
    company?: string
  ): Promise<void> => {
    try {
      const response = await axios.post(`${BASE_URL}/api/auth/register`, {
        username,
        email,
        password,
        company,
      });

      const { data } = response;

      if (data.code === 201) {
        // Registration successful, user can now login
        return;
      } else {
        throw new Error(data.message || 'Registration failed');
      }
    } catch (error) {
      throw error;
    }
  }, []);

  // Logout function
  const logout = useCallback(async (): Promise<void> => {
    try {
      const accessToken = getAccessToken();

      if (accessToken) {
        await axios.post(`${BASE_URL}/api/auth/logout`, {}, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          withCredentials: true,
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Always clear tokens and state
      clearTokens();
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, []);

  // Refresh token function
  const refreshToken = useCallback(async (): Promise<void> => {
    try {
      const response = await axios.post(`${BASE_URL}/api/auth/refresh`, {}, {
        withCredentials: true, // Refresh token from HttpOnly cookie
      });

      const { data } = response;

      if (data.code === 200 && data.data) {
        const { accessToken, expiresIn } = data.data;
        setAccessToken(accessToken, expiresIn);
      } else {
        throw new Error('Token refresh failed');
      }
    } catch (error) {
      clearTokens();
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      throw error;
    }
  }, []);

  // Check authentication status
  const checkAuth = useCallback(async (): Promise<boolean> => {
    const accessToken = getAccessToken();

    if (!accessToken) {
      setAuthState(prev => ({ ...prev, isLoading: false }));
      return false;
    }

    try {
      const response = await axios.get(`${BASE_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const { data } = response;

      if (data.code === 200 && data.data) {
        setAuthState({
          user: data.data,
          isAuthenticated: true,
          isLoading: false,
        });
        return true;
      } else {
        throw new Error('Auth check failed');
      }
    } catch (error) {
      // Token might be expired, try to refresh
      try {
        await refreshToken();
        // After refresh, check auth again
        return checkAuth();
      } catch (refreshError) {
        setAuthState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
        return false;
      }
    }
  }, [refreshToken]);

  // Get current access token (for API calls)
  const getCurrentToken = useCallback((): string | null => {
    return getAccessToken();
  }, []);

  // Expose token getter globally for axios interceptor
  useEffect(() => {
    (window as any).__getAccessToken__ = getCurrentToken;
    (window as any).__refreshToken__ = refreshToken;

    return () => {
      delete (window as any).__getAccessToken__;
      delete (window as any).__refreshToken__;
    };
  }, [getCurrentToken, refreshToken]);

  const value: AuthContextType = {
    ...authState,
    login,
    register,
    logout,
    refreshToken,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook to use auth context
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}

// Export token getter for axios interceptor
export const getAuthAccessToken = (): string | null => {
  return getAccessToken();
};
