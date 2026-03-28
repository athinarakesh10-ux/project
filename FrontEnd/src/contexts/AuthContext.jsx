/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";
import { login, signup, getUserById } from "../services/authService";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in on app start
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      const userId = sessionStorage.getItem("userId");

      if (token && userId) {
        axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

        const response = await getUserById(userId);
        setUser(response.data);
      }
    } catch (error) {
      console.error("[AuthContext] checkAuthStatus error:", error);
      sessionStorage.removeItem("userId");
      localStorage.removeItem("token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const loginUser = async (credentials) => {
    try {
      const response = await login(credentials);
      const { token, user_id, name, role } = response.data;

      localStorage.setItem("token", token);
      sessionStorage.setItem("userId", user_id);

      const userData = {
        id: user_id,
        name,
        email: credentials.email,
        role: role || "student",
      };
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      console.error("[AuthContext] loginUser error:", error);
      throw error;
    }
  };

  const signupUser = async (userData) => {
    await signup(userData);
    // Do not auto-login the user: return success so they can be redirected to the login page
    return { success: true };
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem("userId");
    localStorage.removeItem("token");
    delete axios.defaults.headers.common["Authorization"];
  };

  const value = {
    user,
    loginUser,
    signupUser,
    logout,
    loading,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
