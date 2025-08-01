import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Sidebar from "./components/Sidebar";
import Templates from "./pages/Templates";
import Posts from "./pages/Posts";
import Comments from "./pages/Comments";
import Messages from "./pages/Messages";
import Keywords from "./pages/Keywords";
import Customers from "./pages/Customers";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import MarketingTemplates from "./pages/MarketingTemplates";
import AutoOptInSettings from "./pages/AutoOptInSettings";
import RedisSettings from "./pages/RedisSettings";
import CustomFields from "./pages/CustomFields";
import FieldKeywords from "./pages/FieldKeywords";
import ProtectedRoute from "./components/ProtectedRoute";
import "./styles/global.css";

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 1024);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  
  // Update sidebar state based on screen size
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      // إذا انتقلنا من الجوال إلى سطح المكتب، نفتح الشريط الجانبي تلقائيًا
      if (!mobile) {
        setSidebarOpen(true);
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Toggle sidebar
  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // إغلاق الشريط الجانبي عند الضغط على الخلفية المظلمة (في وضع الجوال فقط)
  const handleOverlayClick = (e) => {
    if (isMobile && sidebarOpen && e.target.classList.contains('main-content')) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="app-container">
      <ToastContainer
        position="top-left"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={true}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      <div 
        className={`main-content ${sidebarOpen ? "" : "sidebar-closed"} ${sidebarOpen && isMobile ? "sidebar-open" : ""}`}
        onClick={handleOverlayClick}
      >
        <Sidebar isOpen={sidebarOpen} toggle={toggleSidebar} />
        <div className="page-content">
          <Routes>
            <Route path="/login" element={<Login />} />

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/templates" element={<Templates />} />
              <Route path="/posts" element={<Posts />} />
              <Route path="/comments" element={<Comments />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/keywords" element={<Keywords />} />
              <Route path="/customers" element={<Customers />} />
              <Route path="/custom-fields" element={<CustomFields />} />
              <Route path="/field-keywords" element={<FieldKeywords />} />
              <Route path="/marketing-templates" element={<MarketingTemplates />} />
              <Route path="/auto-optin-settings" element={<AutoOptInSettings />} />
              <Route path="/redis-settings" element={<RedisSettings />} />
            </Route>
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default App;
