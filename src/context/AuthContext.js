import React, { createContext, useState, useEffect } from "react";

// ✅ إنشاء `AuthContext`
export const AuthContext = createContext();

// ✅ مزود المصادقة (AuthProvider)
export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("token") || null);

  // ✅ عند تسجيل الدخول، يتم حفظ التوكن في `localStorage`
  const login = (newToken) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  };

  // ✅ عند تسجيل الخروج، يتم حذف التوكن وإعادة توجيه المستخدم
  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    window.location.href = "/login"; // إعادة التوجيه إلى صفحة تسجيل الدخول
  };

  return (
    <AuthContext.Provider value={{ token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
