import React, { useState, useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import authService from "../services/auth";
import { Loader } from "lucide-react";

const ProtectedRoute = () => {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // استخدام الدالة المساعدة isAuthenticated من خدمة المصادقة
        setIsAuthenticated(authService.isAuthenticated());
      } catch (error) {
        console.error("خطأ في التحقق من المصادقة:", error);
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="auth-loading">
        <Loader className="loading-icon" />
        <p>جاري التحقق من التصريح...</p>
      </div>
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" />;
};

export default ProtectedRoute;
