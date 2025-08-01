import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import apiService from "../services/apiService";
import "./RedisSettings.css";

const RedisSettings = () => {
  // حالة الإعدادات
  const [settings, setSettings] = useState({
    isEnabled: true,
  });

  // حالة إحصائيات القائمة
  const [queueStats, setQueueStats] = useState({
    isConnected: false,
    active: 0,
    waiting: 0,
    completed: 0,
    failed: 0,
    delayed: 0,
    total: 0,
    status: 'disconnected'
  });

  // حالة واجهة المستخدم
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [savingChanges, setSavingChanges] = useState(false);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(apiService.isOfflineMode());
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // جلب الإعدادات الحالية
  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log("🔄 جاري جلب إعدادات Redis...");
      
      const response = await apiService.getRedisSettings();
      console.log("✅ تم استلام البيانات:", response);
      
      // تحقق من بنية البيانات الواردة
      let settingsData;
      
      if (response && response.data) {
        // إذا كانت البيانات موجودة في حقل data
        console.log("📦 استخدام البيانات من حقل data:", response.data);
        settingsData = response.data;
      } else if (response && response.success && response.data) {
        // إذا كان هناك هيكل نجاح ثم البيانات
        console.log("📦 استخدام البيانات من حقل data بعد success:", response.data);
        settingsData = response.data;
      } else if (response) {
        // إذا كانت البيانات هي الاستجابة نفسها
        console.log("📦 استخدام البيانات مباشرة من الاستجابة");
        settingsData = response;
      } else {
        // إذا لم تكن البيانات موجودة
        throw new Error("تعذر العثور على البيانات في الاستجابة");
      }
      
      // تحديث الإعدادات في حالة التطبيق
      setSettings(settingsData);
      setLastSyncTime(new Date().toLocaleTimeString());
      console.log("✅ تم تحديث الإعدادات في الواجهة:", settingsData);
      
      // جلب حالة Redis أيضًا
      fetchRedisStatus();
      
    } catch (err) {
      console.error("❌ خطأ في جلب الإعدادات:", err);
      // تحسين رسالة الخطأ لتكون أكثر تفصيلاً
      const errorMessage = err.message ? 
        `فشل في جلب إعدادات Redis: ${err.message}` : 
        "فشل في جلب إعدادات Redis. يرجى التأكد من تشغيل الخادم الخلفي.";
      
      setError(errorMessage);
      toast.error("فشل في جلب إعدادات Redis");
    } finally {
      setLoading(false);
    }
  };

  // جلب حالة Redis
  const fetchRedisStatus = async () => {
    setStatusLoading(true);
    try {
      console.log("🔄 جاري جلب حالة Redis...");
      
      const response = await apiService.getRedisStatus();
      console.log("✅ تم استلام حالة Redis:", response);
      
      // تحقق من بنية البيانات الواردة
      let statusData;
      
      if (response && response.data) {
        statusData = response.data;
      } else if (response && response.success && response.data) {
        statusData = response.data;
      } else if (response) {
        statusData = response;
      } else {
        throw new Error("تعذر العثور على بيانات الحالة في الاستجابة");
      }
      
      // تحديث حالة Redis في واجهة المستخدم وتزامن حالة التفعيل بين الإعدادات وحالة Redis
      setQueueStats(statusData);
      
      // تحديث حالة التفعيل في الإعدادات أيضًا (مزامنة مع البيانات الواردة)
      if (statusData.isEnabled !== undefined) {
        setSettings(prevState => ({
          ...prevState,
          isEnabled: statusData.isEnabled
        }));
      }
      
    } catch (err) {
      console.error("❌ خطأ في جلب حالة Redis:", err);
      toast.warning("فشل في جلب حالة Redis");
    } finally {
      setStatusLoading(false);
    }
  };

  // حفظ الإعدادات
  const saveSettings = async () => {
    setSavingChanges(true);
    setError(null);
    try {
      console.log("💾 جاري حفظ إعدادات Redis:", settings);
      const response = await apiService.updateRedisSettings({ isEnabled: settings.isEnabled });
      console.log("✅ استجابة الحفظ:", response);
      
      // تحقق من بنية البيانات الواردة
      let updatedSettings;
      
      if (response.data) {
        updatedSettings = response.data;
      } else if (response.success && response.data) {
        updatedSettings = response.data;
      } else {
        updatedSettings = response;
      }
      
      // تحديث الإعدادات في حالة التطبيق
      setSettings(updatedSettings);
      setLastSyncTime(new Date().toLocaleTimeString());
      toast.success(`تم ${settings.isEnabled ? 'تفعيل' : 'تعطيل'} خدمة Redis بنجاح`);
      
      // تأخير قصير قبل إعادة جلب حالة Redis للتأكد من تطبيق التغييرات
      setTimeout(() => {
        // إعادة جلب حالة Redis بعد تغيير الإعدادات
        fetchRedisStatus();
      }, 1000);
      
    } catch (err) {
      console.error("❌ خطأ في حفظ إعدادات Redis:", err);
      setError("فشل في حفظ إعدادات Redis. يرجى المحاولة مرة أخرى.");
      toast.error("فشل في حفظ إعدادات Redis");
    } finally {
      setSavingChanges(false);
    }
  };

  // تحديث الإعدادات على تغيير المدخلات
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    setSettings(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  // تبديل وضع الاختبار (بدون اتصال)
  const toggleOfflineMode = () => {
    const newOfflineStatus = apiService.toggleOfflineMode();
    setIsOffline(newOfflineStatus);
    toast.info(newOfflineStatus 
      ? "تم تفعيل وضع الاختبار بدون اتصال" 
      : "تم تعطيل وضع الاختبار وتفعيل الاتصال بالخادم"
    );
    // إعادة جلب الإعدادات بعد تغيير وضع الاتصال
    fetchSettings();
  };

  // تقديم النموذج
  const handleSubmit = (e) => {
    e.preventDefault();
    saveSettings();
  };

  // إعادة تحميل الإعدادات من الخادم
  const handleRefresh = () => {
    toast.info("جاري إعادة تحميل إعدادات Redis من الخادم...");
    fetchSettings();
  };

  // تحويل حالة Redis إلى نص مفهوم
  const getStatusText = (status) => {
    if (!settings.isEnabled) {
      return "معطل";
    }
    
    switch (status) {
      case 'connected':
        return "متصل";
      case 'disconnected':
        return "غير متصل";
      case 'error':
        return "خطأ في الاتصال";
      default:
        return "غير معروف";
    }
  };

  // تحويل حالة Redis إلى لون
  const getStatusColor = (status) => {
    if (!settings.isEnabled) {
      return "#888";
    }
    
    switch (status) {
      case 'connected':
        return "#4CAF50";
      case 'disconnected':
        return "#F44336";
      case 'error':
        return "#FF9800";
      default:
        return "#888";
    }
  };

  // جلب الإعدادات عند تحميل الصفحة
  useEffect(() => {
    fetchSettings();
    
    // جلب حالة Redis كل 30 ثانية
    const intervalId = setInterval(() => {
      fetchRedisStatus();
    }, 30000);
    
    // تنظيف الفاصل الزمني عند إلغاء تحميل المكون
    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="redis-settings-container">
      <div className="settings-header">
        <h1 className="settings-title">إعدادات خدمة Redis</h1>
        <button onClick={handleRefresh} className="refresh-button" title="تحديث الإعدادات من الخادم">
          <span className="refresh-icon">↻</span>
        </button>
      </div>
      
      {loading ? (
        <div className="loading-spinner">جاري التحميل...</div>
      ) : error ? (
        <div className="error-message">
          <p>{error}</p>
          <button onClick={fetchSettings} className="retry-button">
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <>
          <div className="redis-status-panel">
            <div className="status-header">
              <h2>حالة الاتصال</h2>
              {statusLoading && <span className="status-loading">جاري التحديث...</span>}
            </div>
            
            <div className="status-indicator" style={{ backgroundColor: getStatusColor(queueStats.status) }}>
              <span className="status-text">{getStatusText(queueStats.status)}</span>
            </div>
            
            <div className="queue-stats">
              <div className="stat-item">
                <span className="stat-label">مهام نشطة:</span>
                <span className="stat-value">{queueStats.active}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">مهام في الانتظار:</span>
                <span className="stat-value">{queueStats.waiting}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">مهام مكتملة:</span>
                <span className="stat-value">{queueStats.completed}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">مهام فاشلة:</span>
                <span className="stat-value">{queueStats.failed}</span>
              </div>
              <div className="stat-item total-stat">
                <span className="stat-label">إجمالي المهام:</span>
                <span className="stat-value">{queueStats.total}</span>
              </div>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="settings-form">
            <div className="form-group">
              <div className="toggle-container">
                <label className="toggle-label">
                  <span className="setting-name">تفعيل خدمة Redis</span>
                  <input
                    type="checkbox"
                    name="isEnabled"
                    checked={settings.isEnabled}
                    onChange={handleInputChange}
                    className="toggle-input"
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <p className="setting-description">
                تمكّن خدمة Redis من معالجة الرسائل في الخلفية وتوفير صف انتظار للعمليات. 
                تعطيل هذه الخدمة سيؤدي إلى معالجة الرسائل بشكل مباشر دون استخدام الطابور.
              </p>
            </div>

            <div className="connection-info">
              <h3>معلومات الاتصال</h3>
              <p className="connection-url">
                <strong>حالة Redis: </strong> 
                <span style={{ color: settings.isEnabled ? '#2ecc71' : '#e74c3c', fontWeight: 'bold' }}>
                  {settings.isEnabled ? 'مفعّل' : 'معطّل'}
                </span>
              </p>
              <div className="connection-stats">
                <p>
                  <strong>آخر اتصال ناجح: </strong> 
                  {settings.stats?.lastConnected 
                    ? new Date(settings.stats.lastConnected).toLocaleString() 
                    : 'لا يوجد'}
                </p>
                <p>
                  <strong>محاولات الاتصال: </strong> 
                  {settings.stats?.connectionAttempts || 0}
                </p>
                <p>
                  <strong>اتصالات ناجحة: </strong> 
                  {settings.stats?.successfulConnections || 0}
                </p>
                <p>
                  <strong>اتصالات فاشلة: </strong> 
                  {settings.stats?.failedConnections || 0}
                </p>
              </div>
            </div>

            <div className="button-container">
              <button 
                type="submit" 
                className="save-button" 
                disabled={savingChanges}
              >
                {savingChanges ? "جاري الحفظ..." : "حفظ الإعدادات"}
              </button>
              
              <button 
                type="button" 
                className="test-toggle-button" 
                onClick={toggleOfflineMode}
              >
                {isOffline 
                  ? "تعطيل وضع الاختبار" 
                  : "تفعيل وضع الاختبار (بدون اتصال)"}
              </button>
            </div>
            
            {lastSyncTime && (
              <p className="last-sync-time">
                آخر تحديث: {lastSyncTime}
              </p>
            )}
          </form>
        </>
      )}
    </div>
  );
};

export default RedisSettings; 