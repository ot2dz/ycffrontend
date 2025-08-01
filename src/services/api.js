import axios from "axios";
import authService from "./auth";

const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? "https://app.soharecipes.com/api/" 
  : "http://localhost:3000/api/";

// إنشاء كائن axios للإعدادات الافتراضية
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000, // 30 ثانية
  withCredentials: true // السماح بإرسال واستقبال الكوكيز عبر النطاقات المختلفة
});

// تعيين التوكن كرأس افتراضي إذا كان موجودًا
const token = authService.getToken();
if (token) {
  api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
}

// اعتراض الطلبات وإضافة توكن المصادقة
api.interceptors.request.use(
  async (config) => {
    // الحصول على التوكن المحدث في كل مرة
    const token = authService.getToken();
    
    // إضافة توكن المصادقة إذا كان متوفرًا (إلا في حالة تسجيل الدخول)
    if (token && !config.url.includes('/auth/login')) {
      console.log("🔒 إضافة توكن المصادقة إلى رأس الطلب");
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    console.error("❌ خطأ في اعتراض الطلب:", error);
    return Promise.reject(error);
  }
);

// اعتراض الاستجابات للتعامل مع أخطاء المصادقة
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    console.error(`❌ خطأ استجابة API: ${error.config?.url}`, error.response?.status);
    
    // إذا كان خطأ المصادقة (401)، قم بتسجيل الخروج
    if (error.response && error.response.status === 401) {
      console.log("❌ خطأ في المصادقة (401): تسجيل الخروج");
      authService.logout();
    }
    
    return Promise.reject(error);
  }
);

export default api;
