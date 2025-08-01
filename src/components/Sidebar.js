import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  Menu, 
  Home, 
  FileText, 
  MessageSquare, 
  Mail,
  ChevronRight, 
  ChevronLeft,
  LogOut,
  Users,
  Key,
  LayoutDashboard,
  BellRing,
  Settings,
  Database,
  ListPlus,
  KeySquare
} from "lucide-react";
import "./Sidebar.css";

const Sidebar = ({ isOpen, toggle }) => {
  const location = useLocation();

  // Sidebar menu items
  const menuItems = [
    { title: "لوحة التحكم", icon: LayoutDashboard, path: "/dashboard" },
    { title: "إدارة القوالب", icon: Home, path: "/templates" },
    { title: "إدارة المنشورات", icon: FileText, path: "/posts" },
    { title: "الكلمات المفتاحية", icon: Key, path: "/keywords" },
    { title: "الزبائن", icon: Users, path: "/customers" },
    { title: "الحقول المخصصة", icon: ListPlus, path: "/custom-fields" },
    { title: "كلمات مفتاحية الحقول", icon: KeySquare, path: "/field-keywords" },
    { title: "إدارة الرسائل التسويقية", icon: BellRing, path: "/marketing-templates" },
    { title: "الاشتراك التلقائي", icon: Settings, path: "/auto-optin-settings" },
    { title: "إعدادات Redis", icon: Database, path: "/redis-settings" },
  ];

  const handleLogout = () => {
    // Add your logout logic here
    console.log("Logging out...");
    // حذف التوكن من التخزين المحلي
    localStorage.removeItem("token");
    // إعادة توجيه المستخدم إلى صفحة تسجيل الدخول
    window.location.href = "/login";
  };

  // Close sidebar on mobile when clicking a link
  const handleLinkClick = () => {
    if (window.innerWidth <= 1024) {
      toggle();
    }
  };
  
  // إضافة مستمع لإغلاق القائمة عند الضغط على مفتاح Escape
  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === 'Escape' && isOpen && window.innerWidth <= 1024) {
        toggle();
      }
    };
    
    document.addEventListener('keydown', handleEscKey);
    
    return () => {
      document.removeEventListener('keydown', handleEscKey);
    };
  }, [isOpen, toggle]);

  return (
    <>
      {/* Sidebar toggle button */}
      <button 
        className={`sidebar-toggle ${isOpen ? "open" : "closed"}`} 
        onClick={toggle}
        aria-label={isOpen ? "Close menu" : "Open menu"}
      >
        {isOpen ? 
          <ChevronRight className="toggle-icon" /> : 
          <ChevronLeft className="toggle-icon" />
        }
      </button>

      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? "open" : "closed"}`}>
        <div className="sidebar-container">
          {/* Header */}
          <div className="sidebar-header">
            <div className="logo-container">
              <Menu className="logo-icon" />
              {isOpen && <span className="logo-text">لوحة التحكم</span>}
            </div>
          </div>

          {/* Navigation */}
          <nav className="sidebar-nav">
            <ul className="nav-list">
              {menuItems.map((item, index) => {
                const isActive = location.pathname === item.path;
                return (
                  <li key={index}>
                    <Link 
                      to={item.path} 
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={handleLinkClick}
                    >
                      <item.icon className="nav-icon" />
                      {isOpen && <span className="nav-text">{item.title}</span>}
                      {!isOpen && isActive && <div className="active-indicator"></div>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Footer */}
          <div className="sidebar-footer">
            <button className="logout-button" onClick={handleLogout}>
              <LogOut className="logout-icon" />
              {isOpen && <span>تسجيل الخروج</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
