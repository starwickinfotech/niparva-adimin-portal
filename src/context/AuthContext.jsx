import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import authService from "../services/authService";
import { clearAuthSession } from "../lib/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const accessToken =
        sessionStorage.getItem("accessToken");

      const refreshToken =
        sessionStorage.getItem("refreshToken");

      if (!accessToken && !refreshToken) {
        setLoading(false);
        return;
      }

      try {
        const currentUser = await authService.getMe();
        setUser(currentUser);
      } catch (error) {
        clearAuthSession();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (credentials) => {
    const result = await authService.login(credentials);
    setUser(result.user);
    return result.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearAuthSession();
      setUser(null);
    }
  };

  const roles = user?.roles || [];
  const permissions = user?.permissions || [];

  const isSuperAdmin = roles.some(
    (role) => role.code === "SUPER_ADMIN"
  );

  const isAdmin = roles.some(
    (role) => role.code === "ADMIN"
  );

  const hasPermission = (permission) =>
    isSuperAdmin || permissions.includes(permission);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        roles,
        permissions,
        isSuperAdmin,
        isAdmin,
        isAuthenticated: Boolean(user),
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}