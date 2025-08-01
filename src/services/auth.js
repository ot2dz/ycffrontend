/**
 * خدمات المصادقة - auth.js
 * ملف موحد لجميع وظائف المصادقة في التطبيق
 */

// الحصول على التوكن من التخزين المحلي
const getToken = () => {
  const token = localStorage.getItem("token");
  //console.log("🔑 الحصول على التوكن:", token ? "موجود" : "غير موجود");
  return token;
};

// التحقق من صلاحية التوكن
const isTokenExpired = (token) => {
  if (!token) return true;
  
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(window.atob(base64));
    const currentTime = Date.now() / 1000;
    const timeLeft = payload.exp - currentTime;
    
    //console.log("⏱️ الوقت المتبقي للتوكن:", Math.floor(timeLeft), "ثانية");
    
    // إذا كان التوكن منتهي الصلاحية أو سينتهي قريبًا (خلال 15 دقيقة)
    return payload.exp < currentTime || timeLeft < 900;
  } catch (e) {
    console.error("❌ خطأ في التحقق من صلاحية التوكن:", e);
    return true;
  }
};

// تسجيل الخروج وحذف بيانات المستخدم
const logout = () => {
  console.log("🚪 تسجيل الخروج وإزالة بيانات المصادقة");
  localStorage.removeItem("token");
  localStorage.removeItem("tokenExpiry");
  localStorage.removeItem("user");
  
  // إعادة توجيه المستخدم إلى صفحة تسجيل الدخول
  window.location.href = "/login";
};

// حفظ بيانات المستخدم المستخرجة من التوكن
const saveUserData = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(window.atob(base64));
    
   // console.log("💾 حفظ بيانات المستخدم من التوكن:", payload.username);
    
    localStorage.setItem("user", JSON.stringify({
      username: payload.username,
      expiresAt: payload.exp
    }));
    
    localStorage.setItem("tokenExpiry", payload.exp * 1000);
  } catch (e) {
    console.error("❌ خطأ في حفظ بيانات المستخدم:", e);
  }
};

// التحقق من حالة المصادقة
const isAuthenticated = () => {
  const token = getToken();
  return token && !isTokenExpired(token);
};

// تسجيل الدخول وحفظ التوكن
const login = (token) => {
  localStorage.setItem("token", token);
  saveUserData(token);
};

// الحصول على معرف المستخدم من التوكن
const getUserId = () => {
  const token = getToken();
  if (!token) return null;
  
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(window.atob(base64));
    return payload.id; // معرف المستخدم من التوكن
  } catch (e) {
    console.error("❌ خطأ في الحصول على معرف المستخدم:", e);
    return null;
  }
};

// تصدير جميع وظائف المصادقة
export const authService = {
  getToken,
  isTokenExpired,
  logout,
  saveUserData,
  isAuthenticated,
  login,
  getUserId
};

export default authService; 