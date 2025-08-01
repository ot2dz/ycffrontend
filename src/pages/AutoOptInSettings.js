import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import apiService from "../services/apiService";
import "./AutoOptInSettings.css";

const AutoOptInSettings = () => {
  // حالة الإعدادات
  const [settings, setSettings] = useState({
    isEnabled: true,
    delaySeconds: 10,
    useRandomDelay: false,
    randomDelayMin: 30,
    randomDelayMax: 120,
    confirmationMessage: "شكراً لك {name}! سيتم إرسال كل ما هو جديد إليك عبر المسنجر أولاً بأول."
  });

  // حالة واجهة المستخدم
  const [loading, setLoading] = useState(false);
  const [savingChanges, setSavingChanges] = useState(false);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(apiService.isOfflineMode());
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // جلب الإعدادات الحالية
  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log("🔄 جاري جلب إعدادات الاشتراك التلقائي...");
      console.log("🔍 عنوان API:", apiService.getBaseUrl ? apiService.getBaseUrl() : "غير متوفر");
      
      const response = await apiService.getAutoOptInSettings();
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
      
    } catch (err) {
      console.error("❌ خطأ في جلب الإعدادات:", err);
      // تحسين رسالة الخطأ لتكون أكثر تفصيلاً
      const errorMessage = err.message ? 
        `فشل في جلب الإعدادات: ${err.message}` : 
        "فشل في جلب الإعدادات. يرجى التأكد من تشغيل الخادم الخلفي على المنفذ 3000.";
      
      setError(errorMessage);
      toast.error("فشل في جلب الإعدادات");
    } finally {
      setLoading(false);
    }
  };

  // حفظ الإعدادات
  const saveSettings = async () => {
    setSavingChanges(true);
    setError(null);
    try {
      console.log("💾 جاري حفظ الإعدادات:", settings);
      const response = await apiService.updateAutoOptInSettings(settings);
      console.log("✅ استجابة الحفظ:", response);
      
      // تحقق من بنية البيانات الواردة
      let updatedSettings;
      
      if (response.data) {
        console.log("📦 استخدام البيانات المحدثة من حقل data:", response.data);
        updatedSettings = response.data;
      } else if (response.success && response.data) {
        console.log("📦 استخدام البيانات المحدثة من حقل data بعد success:", response.data);
        updatedSettings = response.data;
      } else {
        console.log("📦 استخدام البيانات المحدثة مباشرة من الاستجابة");
        updatedSettings = response;
      }
      
      setSettings(updatedSettings);
      setLastSyncTime(new Date().toLocaleTimeString());
      toast.success("تم حفظ الإعدادات بنجاح");
      
    } catch (err) {
      console.error("❌ خطأ في حفظ الإعدادات:", err);
      setError("فشل في حفظ الإعدادات. يرجى المحاولة مرة أخرى.");
      toast.error("فشل في حفظ الإعدادات");
    } finally {
      setSavingChanges(false);
    }
  };

  // تحديث الإعدادات على تغيير المدخلات
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    setSettings(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : 
              (type === "number" ? parseInt(value, 10) : value)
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
    toast.info("جاري إعادة تحميل الإعدادات من الخادم...");
    fetchSettings();
  };

  // جلب الإعدادات عند تحميل الصفحة
  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <div className="auto-optin-settings-container">
      <div className="settings-header">
        <h1 className="settings-title">إعدادات الاشتراك التلقائي في الرسائل التسويقية</h1>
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
        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-group">
            <div className="toggle-container">
              <label className="toggle-label">
                <span className="setting-name">تفعيل الاشتراك التلقائي</span>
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
              عند تفعيل هذا الخيار، سيتم إرسال طلبات الاشتراك في الرسائل التسويقية تلقائياً للعملاء الجدد
            </p>
          </div>

          <div className="form-group">
            <label className="input-label">
              <span className="setting-name">تأخير الإرسال (بالثواني)</span>
              <input
                type="number"
                name="delaySeconds"
                value={settings.delaySeconds}
                onChange={handleInputChange}
                min="10"
                className="number-input"
                disabled={!settings.isEnabled}
              />
            </label>
            <p className="setting-description">
              المدة التي سيتم انتظارها قبل إرسال طلب الاشتراك بعد رسالة العميل الأولى (10 ثانية أو أكثر)
            </p>
          </div>

          <div className="form-group">
            <div className="toggle-container">
              <label className="toggle-label">
                <span className="setting-name">استخدام تأخير عشوائي</span>
                <input
                  type="checkbox"
                  name="useRandomDelay"
                  checked={settings.useRandomDelay}
                  onChange={handleInputChange}
                  className="toggle-input"
                  disabled={!settings.isEnabled}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <p className="setting-description">
              إضافة وقت عشوائي إلى التأخير الأساسي لجعل الطلبات تبدو أكثر طبيعية
            </p>
            
            {settings.useRandomDelay && (
              <div className="random-delay-inputs">
                <div className="input-row">
                  <label className="input-label">
                    <span className="setting-sub-name">الحد الأدنى (ثانية)</span>
                    <input
                      type="number"
                      name="randomDelayMin"
                      value={settings.randomDelayMin}
                      onChange={handleInputChange}
                      min="10"
                      max={settings.randomDelayMax - 1}
                      className="number-input"
                    />
                  </label>
                  
                  <label className="input-label">
                    <span className="setting-sub-name">الحد الأقصى (ثانية)</span>
                    <input
                      type="number"
                      name="randomDelayMax"
                      value={settings.randomDelayMax}
                      onChange={handleInputChange}
                      min={settings.randomDelayMin + 1}
                      className="number-input"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="input-label">
              <span className="setting-name">رسالة التأكيد بعد الاشتراك</span>
              <textarea
                name="confirmationMessage"
                value={settings.confirmationMessage}
                onChange={handleInputChange}
                className="text-input confirmation-message"
                disabled={!settings.isEnabled}
                rows="3"
              />
            </label>
            <p className="setting-description">
              الرسالة التي سيتلقاها العميل بعد الموافقة على الاشتراك. استخدم {'{name}'} لإضافة اسم العميل تلقائياً.
            </p>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="save-button"
              disabled={savingChanges}
            >
              {savingChanges ? "جاري الحفظ..." : "حفظ الإعدادات"}
            </button>
            
            {lastSyncTime && (
              <span className="last-sync">
                آخر مزامنة: {lastSyncTime}
              </span>
            )}
          </div>
        </form>
      )}

      <div className="settings-info-card">
        <h3>معلومات عن الاشتراك التلقائي</h3>
        <p>
          خدمة الاشتراك التلقائي تقوم بإرسال طلبات للموافقة على الرسائل التسويقية للعملاء الجدد تلقائياً بعد فترة زمنية محددة من أول تفاعل لهم مع الصفحة.
        </p>
        <ul>
          <li>
            يتم إرسال طلب الموافقة فقط للعملاء الذين لم يسبق لهم الاشتراك أو لم يكن لديهم طلب معلق.
          </li>
          <li>
            قم بضبط فترة التأخير بعناية - إرسال الطلب مبكراً جداً قد يؤدي إلى تجاهل العميل له.
          </li>
          <li>
            يمكنك تخصيص رسالة التأكيد التي سيتلقاها العميل بعد موافقته على الاشتراك في الرسائل التسويقية.
          </li>
          <li>
            استخدام التأخير العشوائي يساعد في جعل الطلبات تبدو أكثر طبيعية وأقل آلية.
          </li>
        </ul>
      </div>
      
      <div className="debug-section">
        <button 
          onClick={toggleOfflineMode} 
          className={`offline-toggle-button ${isOffline ? 'offline-active' : ''}`}
        >
          {isOffline ? "إلغاء وضع الاختبار" : "تفعيل وضع الاختبار بدون اتصال"}
        </button>
        <div className="debug-info">
          <p className="debug-label">حالة الاتصال: 
            <span className={`debug-status ${isOffline ? 'offline' : 'online'}`}>
              {isOffline ? "وضع الاختبار (بدون اتصال)" : "متصل بالخادم"}
            </span>
          </p>
          <p className="debug-description">
            في وضع الاختبار، لن يتم إرسال طلبات حقيقية إلى واجهة برمجة تطبيقات فيسبوك. 
            يمكنك اختبار الواجهة بأمان دون القلق بشأن إرسال رسائل للعملاء.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AutoOptInSettings; 