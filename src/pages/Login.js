import React, { useState, useEffect } from "react";
import api from "../services/api";
import authService from "../services/auth";
import { useNavigate, useLocation } from "react-router-dom";
import { Loader, AlertCircle, CheckCircle, Lock, User } from "lucide-react";
import "./Login.css";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [redirectMessage, setRedirectMessage] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // التحقق مما إذا كان المستخدم قد تم توجيهه من صفحة محمية
    const params = new URLSearchParams(location.search);
    const from = params.get("from");
    if (from) {
      setRedirectMessage(`يرجى تسجيل الدخول للوصول إلى ${decodeURIComponent(from)}`);
    }

    // التحقق مما إذا كان المستخدم مسجل دخوله بالفعل
    const checkAuth = async () => {
      try {
        if (authService.isAuthenticated()) {
          // المستخدم مسجل دخوله بالفعل، توجيهه إلى لوحة التحكم
          navigate("/dashboard");
        }
      } catch (error) {
        console.error("خطأ في التحقق من حالة المصادقة:", error);
      }
    };
    
    checkAuth();
  }, [location.search, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    
    try {
      // التحقق من صحة البيانات
      if (!username.trim()) {
        setError("يرجى إدخال اسم المستخدم");
        setLoading(false);
        return;
      }
      
      if (!password.trim()) {
        setError("يرجى إدخال كلمة المرور");
        setLoading(false);
        return;
      }
      
      console.log("🔑 محاولة تسجيل الدخول باستخدام:", username);
      
      // إرسال طلب تسجيل الدخول مع المزيد من الخيارات
      const response = await api.post("auth/login", 
        { username, password },
        { 
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          timeout: 15000 // زيادة المهلة إلى 15 ثواني
        }
      );

      console.log("✅ استجابة تسجيل الدخول:", response.status);

      // التحقق من نجاح العملية
      if (response.data && response.data.token) {
        console.log("🔐 تم استلام التوكن بنجاح، طول التوكن:", response.data.token.length);
        
        // التحقق من أن التوكن صالح بسيطًا
        if (response.data.token.split('.').length !== 3) {
          console.error("⚠️ شكل التوكن غير صالح:", response.data.token.substring(0, 20) + "...");
          setError("تم استلام توكن غير صالح من الخادم. يرجى المحاولة مرة أخرى.");
          setLoading(false);
          return;
        }
        
        // استخدام خدمة المصادقة لتسجيل الدخول
        authService.login(response.data.token);
        
        // إظهار رسالة نجاح
        setSuccess("تم تسجيل الدخول بنجاح! جارٍ توجيهك إلى لوحة التحكم...");
        
        // تأخير قصير قبل التوجيه لإظهار رسالة النجاح
        setTimeout(() => {
          navigate("/dashboard");
        }, 1500);
      } else {
        console.error("❌ الاستجابة لا تحتوي على توكن:", response.data);
        setError("حدث خطأ غير متوقع. تم استلام استجابة من الخادم لكن بدون توكن صالح.");
      }
    } catch (error) {
      console.error("❌ خطأ في تسجيل الدخول:", error);
      
      // طباعة تفاصيل أكثر عن الخطأ
      if (error.response) {
        console.error("❌ استجابة خطأ:", error.response.status, error.response.data);
        
        if (error.response.status === 401) {
          setError("اسم المستخدم أو كلمة المرور غير صحيحة");
        } else if (error.response.data && error.response.data.message) {
          setError(error.response.data.message);
        } else {
          setError("حدث خطأ أثناء محاولة تسجيل الدخول. يرجى المحاولة مرة أخرى.");
        }
      } else if (error.request) {
        console.error("❌ لا توجد استجابة من الخادم:", error.request);
        setError("لا يمكن الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت.");
      } else {
        console.error("❌ خطأ آخر:", error.message);
        setError("حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <h2 className="login-title">
        <Lock className="login-icon" />
        تسجيل الدخول
      </h2>
      
      {redirectMessage && (
        <div className="redirect-message">
          <AlertCircle size={18} />
          <span>{redirectMessage}</span>
        </div>
      )}
      
      <form onSubmit={handleLogin} className="login-form">
        <div className="form-group">
          <label htmlFor="username">
            <User size={18} />
            اسم المستخدم:
          </label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="أدخل اسم المستخدم"
            disabled={loading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">
            <Lock size={18} />
            كلمة المرور:
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="أدخل كلمة المرور"
            disabled={loading}
            required
          />
        </div>

        {error && (
          <div className="error-message">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}
        
        {success && (
          <div className="success-message">
            <CheckCircle size={18} />
            <span>{success}</span>
          </div>
        )}
        
        <button type="submit" className="login-button" disabled={loading}>
          {loading ? (
            <>
              <Loader className="loading-icon" />
              جارِ تسجيل الدخول...
            </>
          ) : (
            <>
              <Lock size={18} />
              تسجيل الدخول
            </>
          )}
        </button>
      </form>
      
      <div className="login-footer">
        <p>هذه الصفحة محمية. يرجى تسجيل الدخول للوصول إلى لوحة التحكم.</p>
      </div>
    </div>
  );
}

export default Login;