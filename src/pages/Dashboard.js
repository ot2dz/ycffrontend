import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const [statistics, setStatistics] = useState({
    keywords: 0,
    posts: 0,
    customers: 0,
  });
  const [queueStats, setQueueStats] = useState({
    active: 0,
    waiting: 0,
    completed: 0,
    failed: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [queueLoading, setQueueLoading] = useState(true);
  const [error, setError] = useState(null);
  const [clearingFailed, setClearingFailed] = useState(false);

  // جلب الإحصائيات
  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        setLoading(true);
        
        // جلب إحصائيات الكلمات المفتاحية
        try {
          const keywordsResponse = await api.get("keywords");
          statistics.keywords = keywordsResponse.data.length;
        } catch (err) {
          console.error("Error fetching keywords:", err);
        }
        
        // جلب إحصائيات المنشورات
        try {
          const postsResponse = await api.get("facebook/posts");
          statistics.posts = postsResponse.data.length;
        } catch (err) {
          console.error("Error fetching posts:", err);
        }
        
        // جلب إحصائيات العملاء
        try {
          const customersResponse = await api.get("facebook/active-customers");
          statistics.customers = customersResponse.data.customers.length;
        } catch (err) {
          console.error("Error fetching customers:", err);
        }
        
        setStatistics({...statistics});

        // جلب إحصائيات قائمة الانتظار
        try {
          setQueueLoading(true);
          const queueResponse = await api.get("facebook/keywords/queue/status");
          setQueueStats(queueResponse.data);
        } catch (queueError) {
          console.error("Error fetching queue stats:", queueError);
        } finally {
          setQueueLoading(false);
        }

      } catch (error) {
        setError("حدث خطأ أثناء جلب الإحصائيات");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchStatistics();

    // تحديث إحصائيات قائمة الانتظار كل 30 ثانية
    const queueStatsInterval = setInterval(async () => {
      try {
        const queueResponse = await api.get("facebook/keywords/queue/status");
        setQueueStats(queueResponse.data);
      } catch (error) {
        console.error("Error updating queue stats:", error);
      }
    }, 30000);

    return () => {
      clearInterval(queueStatsInterval);
    };
  }, []);

  // مسح الرسائل الفاشلة
  const clearFailedJobs = async () => {
    try {
      setClearingFailed(true);
      await api.post("keywords/queue/clear-failed");
      // تحديث الإحصائيات بعد المسح
      const queueResponse = await api.get("keywords/queue/status");
      setQueueStats(queueResponse.data);
    } catch (error) {
      console.error("Error clearing failed jobs:", error);
    } finally {
      setClearingFailed(false);
    }
  };

  // التنقل إلى صفحات أخرى
  const navigateToKeywords = () => navigate("/keywords");
  const navigateToPosts = () => navigate("/posts");
  const navigateToCustomers = () => navigate("/customers");
  const navigateToSettings = () => navigate("/settings");

  return (
    <div className="dashboard">
      <h1>لوحة التحكم</h1>

      {error && <div className="error-message">{error}</div>}

      <div className="statistics-container">
        {/* صناديق الإحصائيات */}
        <div className="statistics-box">
          <h3>الكلمات المفتاحية</h3>
          {loading ? (
            <div className="loading-spinner"></div>
          ) : (
            <div className="stat-number">{statistics.keywords}</div>
          )}
        </div>
        
        <div className="statistics-box">
          <h3>المنشورات</h3>
          {loading ? (
            <div className="loading-spinner"></div>
          ) : (
            <div className="stat-number">{statistics.posts}</div>
          )}
        </div>
        
        <div className="statistics-box">
          <h3>العملاء</h3>
          {loading ? (
            <div className="loading-spinner"></div>
          ) : (
            <div className="stat-number">{statistics.customers}</div>
          )}
        </div>

        {/* إحصائيات قائمة انتظار الرسائل */}
        <div className="statistics-box queue-stats">
          <h3>قائمة انتظار الرسائل</h3>
          {queueLoading ? (
            <div className="loading-spinner"></div>
          ) : (
            <>
              <div className="queue-stats-grid">
                <div className="queue-stat">
                  <span className="stat-label">نشطة</span>
                  <span className="stat-value active">{queueStats.active}</span>
                </div>
                <div className="queue-stat">
                  <span className="stat-label">في الانتظار</span>
                  <span className="stat-value waiting">{queueStats.waiting}</span>
                </div>
                <div className="queue-stat">
                  <span className="stat-label">مكتملة</span>
                  <span className="stat-value completed">{queueStats.completed}</span>
                </div>
                <div className="queue-stat">
                  <span className="stat-label">فاشلة</span>
                  <span className="stat-value failed">{queueStats.failed}</span>
                </div>
                <div className="queue-stat total">
                  <span className="stat-label">المجموع</span>
                  <span className="stat-value">{queueStats.total}</span>
                </div>
              </div>
              {queueStats.failed > 0 && (
                <button 
                  className="clear-failed-btn" 
                  onClick={clearFailedJobs}
                  disabled={clearingFailed}
                >
                  {clearingFailed ? "جارِ المسح..." : "مسح الرسائل الفاشلة"}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="navigation-cards">
        <div className="nav-card" onClick={navigateToKeywords}>
          <div className="nav-icon">🔑</div>
          <h3>الكلمات المفتاحية</h3>
          <p>إدارة الكلمات المفتاحية والردود الآلية</p>
        </div>
        
        <div className="nav-card" onClick={navigateToPosts}>
          <div className="nav-icon">📝</div>
          <h3>المنشورات</h3>
          <p>إدارة منشورات الصفحة والتعليقات</p>
        </div>
        
        <div className="nav-card" onClick={navigateToCustomers}>
          <div className="nav-icon">👥</div>
          <h3>العملاء</h3>
          <p>إدارة العملاء وإرسال الرسائل</p>
        </div>
        
        <div className="nav-card" onClick={navigateToSettings}>
          <div className="nav-icon">⚙️</div>
          <h3>الإعدادات</h3>
          <p>تخصيص إعدادات التطبيق</p>
        </div>
      </div>
    </div>
  );
}

export default Dashboard; 