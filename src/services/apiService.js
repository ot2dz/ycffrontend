import axios from 'axios';
import authService from './auth';

const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? "https://app.soharecipes.com"
  : "http://localhost:3000";

// إنشاء نسخة من Axios مع إعدادات مخصصة
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // زيادة مهلة الاتصال إلى 30 ثانية لتحمل عمليات رفع الصور
  headers: {
    'Content-Type': 'application/json',
  }
});

// إضافة اعتراض للطلبات قبل إرسالها لإضافة توكن المصادقة
api.interceptors.request.use(
  (config) => {
    // الحصول على توكن المصادقة من خدمة المصادقة
    const token = authService.getToken();
    
    // طباعة معلومات عن الطلب للتشخيص
    console.log(`🔍 طلب API إلى: ${config.url}`);
    
    // تخطي التحقق لطلبات تسجيل الدخول
    if (config.url.includes('/auth/login')) {
      console.log("⏩ تخطي إضافة التوكن لطلب المصادقة");
      return config;
    }
    
    if (token) {
      console.log("🔒 إضافة التوكن إلى رأس الطلب");
      // إضافة توكن المصادقة إلى رأس الطلب
      config.headers["Authorization"] = `Bearer ${token}`;
    } else {
      console.log("⚠️ تحذير: لا يوجد توكن متاح للطلب");
    }
    
    return config;
  },
  (error) => {
    console.error("❌ خطأ في اعتراض الطلب:", error);
    return Promise.reject(error);
  }
);

// إضافة اعتراض للاستجابات للتعامل مع أخطاء المصادقة
api.interceptors.response.use(
  (response) => {
    // استجابة ناجحة
    return response;
  },
  (error) => {
    // معالجة خطأ الاستجابة
    console.error(`❌ خطأ استجابة API: ${error.config?.url}`, error.response?.status);
    
    // إذا كان خطأ المصادقة (401)، قم بإعادة توجيه المستخدم إلى صفحة تسجيل الدخول
    if (error.response && error.response.status === 401) {
      console.log("❌ خطأ في المصادقة (401): توجيه المستخدم إلى صفحة تسجيل الدخول");
      authService.logout(); // استخدام وظيفة تسجيل الخروج من خدمة المصادقة
    }
    
    return Promise.reject(error);
  }
);

// وضع للعمل بدون اتصال للاختبار
let offlineMode = false;

// دالة لتبديل وضع عدم الاتصال
const toggleOfflineMode = () => {
  offlineMode = !offlineMode;
  return offlineMode;
};

// دالة للتحقق من وضع عدم الاتصال
const isOfflineMode = () => offlineMode;

// تعديل الدوال الرئيسية للتعامل مع وضع عدم الاتصال
const fetchCustomers = async () => {
  if (offlineMode) {
    // إرجاع بيانات وهمية للاختبار
    return generateMockCustomers();
  }
  
  try {
    const response = await api.get('/facebook/active-customers');
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في جلب بيانات العملاء:', error);
    throw formatApiError(error, 'فشل في جلب بيانات العملاء');
  }
};

const sendBulkMessage = async (message, images = []) => {
  if (offlineMode) {
    // محاكاة استجابة نجاح
    await new Promise(resolve => setTimeout(resolve, 1500)); // تأخير اصطناعي
    return mockSuccessResponse();
  }
  
  try {
    const response = await api.post('/facebook/send-bulk-message', {
      message,
      images
    });
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في إرسال الرسالة الموحدة:', error);
    throw formatApiError(error, 'فشل في إرسال الرسالة الموحدة');
  }
};

const sendMarketingMessage = async (message, images = []) => {
  if (offlineMode) {
    // محاكاة استجابة نجاح
    await new Promise(resolve => setTimeout(resolve, 1500)); // تأخير اصطناعي
    return mockSuccessResponse();
  }
  
  try {
    const response = await api.post('/facebook/send-marketing-message', {
      message,
      images
    });
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في إرسال الرسالة التسويقية:', error);
    throw formatApiError(error, 'فشل في إرسال الرسالة التسويقية');
  }
};

const uploadImages = async (formData) => {
  if (offlineMode) {
    // محاكاة استجابة نجاح لرفع الصور
    await new Promise(resolve => setTimeout(resolve, 2000)); // تأخير اصطناعي
    return mockImageUploadResponse();
  }
  
  // التأكد من تسجيل الدخول قبل رفع الصور
  if (!authService.isAuthenticated()) {
    console.error('❌ غير مصرح: يجب تسجيل الدخول');
    throw formatApiError(
      { response: { status: 401 } },
      'غير مصرح: يجب تسجيل الدخول'
    );
  }
  
  try {
    console.log("🔍 جاري رفع الصور إلى المسار:", '/api/upload/images');
    
    // توكن المصادقة سيضاف تلقائياً بواسطة معترض الطلبات
    const response = await api.post('/api/upload/images', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 60000 // زيادة المهلة إلى 60 ثانية لطلبات رفع الصور
    });
    
    console.log("✅ تم رفع الصور بنجاح. استجابة:", response.data);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في رفع الصور:', error);
    
    // تحسين رسائل الخطأ لتسهيل التشخيص
    if (error.response) {
      console.error('❌ استجابة الخطأ:', error.response.status, error.response.data);
    } else if (error.request) {
      console.error('❌ لم يتم تلقي استجابة من الخادم:', error.message);
    }
    
    throw formatApiError(error, 'فشل في رفع الصور');
  }
};

// دالة لرفع وسائط متعددة (صور، فيديو، صوت)
const uploadMedia = async (formData) => {
  if (offlineMode) {
    // محاكاة استجابة نجاح لرفع الوسائط
    await new Promise(resolve => setTimeout(resolve, 2500)); // تأخير اصطناعي أطول للوسائط
    return mockMediaUploadResponse();
  }
  
  // التأكد من تسجيل الدخول قبل رفع الوسائط
  if (!authService.isAuthenticated()) {
    console.error('❌ غير مصرح: يجب تسجيل الدخول');
    throw formatApiError(
      { response: { status: 401 } },
      'غير مصرح: يجب تسجيل الدخول'
    );
  }
  
  try {
    console.log("🔍 جاري رفع الوسائط المتعددة إلى المسار:", '/api/upload/media');
    
    // توكن المصادقة سيضاف تلقائياً بواسطة معترض الطلبات
    const response = await api.post('/api/upload/media', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 120000 // زيادة المهلة إلى 120 ثانية لطلبات رفع الوسائط (الفيديو قد يستغرق وقتاً أطول)
    });
    
    // البيانات تأتي بالفعل مع معلومات النوع من الخادم
    console.log("✅ تم رفع الوسائط بنجاح. استجابة:", response.data);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في رفع الوسائط:', error);
    
    // تحسين رسائل الخطأ لتسهيل التشخيص
    if (error.response) {
      console.error('❌ استجابة الخطأ:', error.response.status, error.response.data);
    } else if (error.request) {
      console.error('❌ لم يتم تلقي استجابة من الخادم:', error.message);
    }
    
    throw formatApiError(error, 'فشل في رفع الوسائط');
  }
};

// دالة مساعدة لتنسيق رسائل الخطأ
const formatApiError = (error, defaultMessage) => {
  let errorMessage = defaultMessage || 'حدث خطأ غير متوقع';
  let errorDetails = '';
  let errorType = 'UNKNOWN_ERROR';
  
  if (error.isTimeout) {
    errorType = 'TIMEOUT_ERROR';
    errorMessage = 'انتهت مهلة الاتصال بخادم Facebook API';
    errorDetails = 'قد تكون الشبكة بطيئة أو خدمة Facebook غير متوفرة مؤقتًا. يرجى المحاولة مرة أخرى لاحقًا.';
  } else if (error.networkError) {
    errorType = 'NETWORK_ERROR';
    errorMessage = 'فشل الاتصال بالخادم';
    errorDetails = 'يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.';
  } else if (error.serverError) {
    errorType = 'SERVER_ERROR';
    errorMessage = `خطأ في الخادم (${error.statusCode})`;
    errorDetails = error.serverMessage || 'حدث خطأ أثناء معالجة طلبك.';
  } else if (error.response) {
    errorType = 'API_ERROR';
    
    if (error.response.status === 401) {
      errorMessage = 'غير مصرح: يجب تسجيل الدخول';
      errorDetails = 'انتهت جلسة العمل أو لم يتم تسجيل الدخول. يرجى تسجيل الدخول مرة أخرى.';
    } else {
      errorMessage = error.response.data?.message || 'حدث خطأ في استجابة API';
      errorDetails = error.response.data?.error || '';
    }
  }
  
  return {
    type: errorType,
    message: errorMessage,
    details: errorDetails,
    original: error
  };
};

// دوال مساعدة لتوليد بيانات وهمية للاختبار
const generateMockCustomers = () => {
  const mockCustomers = [];
  const now = new Date();
  
  for (let i = 1; i <= 25; i++) {
    const randomTime = new Date(now.getTime() - Math.random() * 24 * 60 * 60 * 1000);
    mockCustomers.push({
      id: `12345678901234${i}`,
      name: `زبون تجريبي ${i}`,
      profile_pic: i % 3 === 0 ? null : `https://randomuser.me/api/portraits/${i % 2 ? 'men' : 'women'}/${i}.jpg`,
      updated_time: randomTime.toISOString(),
      marketing_opt_in_status: i % 3 === 0 ? 'OPTED_IN' : 'NOT_OPTED_IN',
      notification_token: i % 3 === 0 ? `MOCK_TOKEN_${i}` : null
    });
  }
  
  return {
    success: true,
    customers: mockCustomers
  };
};

const mockSuccessResponse = () => {
  return {
    success: true,
    stats: {
      totalCustomers: 25,
      sentCount: 23,
      failedCount: 2,
      details: 'تم إرسال الرسالة بنجاح إلى معظم العملاء'
    }
  };
};

const mockImageUploadResponse = () => {
  return {
    success: true,
    data: [
      {
        originalName: 'صورة1.jpg',
        fileName: 'optimized-mock-image1.jpg',
        url: 'https://via.placeholder.com/600x400?text=صورة+تجريبية+1',
        size: 45000
      },
      {
        originalName: 'صورة2.jpg',
        fileName: 'optimized-mock-image2.jpg',
        url: 'https://via.placeholder.com/800x600?text=صورة+تجريبية+2',
        size: 65000
      }
    ]
  };
};

// محاكاة استجابة رفع الوسائط المتعددة
const mockMediaUploadResponse = () => {
  return {
    success: true,
    data: [
      {
        originalName: 'صورة1.jpg',
        fileName: 'mock-image1.jpg',
        url: 'https://via.placeholder.com/600x400?text=صورة+تجريبية+1',
        size: 45000,
        type: 'image'
      },
      {
        originalName: 'فيديو1.mp4',
        fileName: 'mock-video1.mp4',
        url: 'https://example.com/mock-video1.mp4',
        size: 1240000,
        type: 'video'
      },
      {
        originalName: 'صوت1.mp3',
        fileName: 'mock-audio1.mp3',
        url: 'https://example.com/mock-audio1.mp3',
        size: 320000,
        type: 'audio'
      }
    ]
  };
};

// دالة لجلب إعدادات الاشتراك التلقائي
const getAutoOptInSettings = async () => {
  if (offlineMode) {
    // إرجاع بيانات وهمية للاختبار
    await new Promise(resolve => setTimeout(resolve, 800));
    return {
      isEnabled: true,
      delaySeconds: 60,
      useRandomDelay: false,
      randomDelayMin: 30,
      randomDelayMax: 120,
    };
  }
  
  try {
    const response = await api.get('/api/auto-optin/settings');
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في جلب إعدادات الاشتراك التلقائي:', error);
    throw formatApiError(error, 'فشل في جلب إعدادات الاشتراك التلقائي');
  }
};

// دالة لتحديث إعدادات الاشتراك التلقائي
const updateAutoOptInSettings = async (settingsData) => {
  if (offlineMode) {
    // محاكاة استجابة نجاح
    await new Promise(resolve => setTimeout(resolve, 1200));
    return {
      ...settingsData,
      updatedAt: new Date().toISOString()
    };
  }
  
  try {
    const response = await api.put('/api/auto-optin/settings', settingsData);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في تحديث إعدادات الاشتراك التلقائي:', error);
    throw formatApiError(error, 'فشل في تحديث إعدادات الاشتراك التلقائي');
  }
};

// دالة لجلب العملاء المشتركين في الرسائل التسويقية (OPTED_IN)
const fetchOptedInCustomers = async () => {
  if (offlineMode) {
    // إرجاع بيانات وهمية للاختبار
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const mockCustomers = [];
    const now = new Date();
    
    for (let i = 1; i <= 15; i++) {
      const randomTime = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000);
      mockCustomers.push({
        id: `12345678901234${i}`,
        name: `مشترك ${i}`,
        profile_pic: i % 3 === 0 ? null : `https://randomuser.me/api/portraits/${i % 2 ? 'men' : 'women'}/${i}.jpg`,
        updated_time: randomTime.toISOString(),
        marketing_opt_in_status: 'OPTED_IN',
        notification_token: `TOKEN_${i}`,
        token_expiry: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString()
      });
    }
    
    // إضافة إحصائيات خاصة بحالات الاشتراك
    const mockStats = {
      optedIn: 48,
      optedOut: 75,
      pending: 23,
      total: 146
    };
    
    return {
      success: true,
      optedInCustomers: mockCustomers,
      total: mockCustomers.length,
      stats: mockStats
    };
  }
  
  try {
    // جلب العملاء المشتركين - تصحيح المسار بإزالة '/api' من البداية
    const customersResponse = await api.get('api/facebook/opted-in-customers');
    
    // جلب إحصائيات التسويق - تصحيح المسار أيضًا هنا
    const statsResponse = await api.get('api/facebook/marketing-stats');
    
    // دمج البيانات
    return {
      ...customersResponse.data,
      stats: statsResponse.data.success ? statsResponse.data.stats : null
    };
  } catch (error) {
    console.error('❌ خطأ في جلب العملاء المشتركين:', error);
    throw formatApiError(error, 'فشل في جلب قائمة العملاء المشتركين');
  }
};

// دالة للحصول على إعدادات Redis
const getRedisSettings = async () => {
  if (offlineMode) {
    // إرجاع بيانات وهمية للاختبار
    return mockRedisSettings();
  }
  
  try {
    const response = await api.get('/api/redis/settings');
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في جلب إعدادات Redis:', error);
    throw formatApiError(error, 'فشل في جلب إعدادات Redis');
  }
};

// دالة لتحديث إعدادات Redis
const updateRedisSettings = async (settingsData) => {
  if (offlineMode) {
    // محاكاة استجابة نجاح
    await new Promise(resolve => setTimeout(resolve, 800)); // تأخير اصطناعي
    return {
      success: true,
      message: 'تم تحديث إعدادات Redis بنجاح (وضع محاكاة)',
      data: { ...mockRedisSettings().data, ...settingsData }
    };
  }
  
  try {
    const response = await api.put('/api/redis/settings', settingsData);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في تحديث إعدادات Redis:', error);
    throw formatApiError(error, 'فشل في تحديث إعدادات Redis');
  }
};

// دالة للحصول على حالة Redis
const getRedisStatus = async () => {
  if (offlineMode) {
    // إرجاع بيانات وهمية للاختبار
    return mockRedisStatus();
  }
  
  try {
    const response = await api.get('/api/redis/status');
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في جلب حالة Redis:', error);
    throw formatApiError(error, 'فشل في جلب حالة Redis');
  }
};

// دالة مساعدة لتوليد بيانات وهمية لإعدادات Redis
const mockRedisSettings = () => {
  return {
    success: true,
    message: 'تم استرجاع إعدادات Redis بنجاح (وضع محاكاة)',
    data: {
      isDefault: true,
      isEnabled: true,
      stats: {
        lastConnected: new Date().toISOString(),
        connectionAttempts: 5,
        failedConnections: 1,
        successfulConnections: 4
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  };
};

// دالة مساعدة لتوليد بيانات وهمية لحالة Redis
const mockRedisStatus = () => {
  return {
    success: true,
    message: 'تم استرجاع حالة Redis بنجاح (وضع محاكاة)',
    data: {
      isEnabled: true,
      isConnected: true,
      stats: {
        lastConnected: new Date().toISOString(),
        connectionAttempts: 5,
        failedConnections: 1,
        successfulConnections: 4
      },
      active: 2,
      waiting: 0,
      completed: 15,
      failed: 1,
      delayed: 0,
      total: 18,
      status: 'connected'
    }
  };
};

// دالة لإرجاع عنوان API الأساسي (للتشخيص)
const getBaseUrl = () => API_BASE_URL;

// ✅ جلب تصنيفات فيسبوك المخصصة
export const fetchFacebookLabels = async () => {
  try {
    const response = await api.get('api/facebook/labels');
    
    if (response.data.success) {
      return {
        success: true,
        labels: response.data.labels
      };
    } else {
      console.error('❌ فشل في جلب تصنيفات فيسبوك:', response.data.message);
      return {
        success: false,
        message: response.data.message
      };
    }
  } catch (error) {
    let errorMessage = 'فشل في جلب تصنيفات فيسبوك';
    let errorDetails = 'حدث خطأ أثناء الاتصال بالخادم';
    
    if (error.code === 'ECONNABORTED') {
      errorMessage = 'انتهت مهلة الاتصال بخادم Facebook API';
      errorDetails = 'قد تكون الشبكة بطيئة أو خدمة Facebook غير متوفرة مؤقتًا. يرجى المحاولة مرة أخرى لاحقًا.';
    } else if (error.response) {
      errorMessage = `خطأ ${error.response.status}: ${error.response.data?.message || 'حدث خطأ'}`;
      if (error.response.status === 401 || error.response.status === 403) {
        errorDetails = 'قد تكون غير مصرح لك بالوصول أو انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى.';
      }
    }
    
    console.error('❌ خطأ في جلب تصنيفات فيسبوك:', error);
    
    return {
      success: false,
      message: errorMessage,
      details: errorDetails
    };
  }
};

// ✅ إنشاء تصنيف/علامة جديدة في فيسبوك
export const createFacebookLabel = async (labelName) => {
  try {
    if (!labelName || typeof labelName !== 'string' || labelName.trim() === '') {
      return {
        success: false,
        message: 'اسم التصنيف مطلوب ولا يمكن أن يكون فارغاً'
      };
    }
    
    const response = await api.post('api/facebook/labels', { labelName });
    
    if (response.data.success) {
      return {
        success: true,
        message: response.data.message,
        label: response.data.label
      };
    } else {
      console.error('❌ فشل في إنشاء تصنيف فيسبوك:', response.data.message);
      return {
        success: false,
        message: response.data.message
      };
    }
  } catch (error) {
    let errorMessage = 'فشل في إنشاء تصنيف فيسبوك';
    let errorDetails = 'حدث خطأ أثناء الاتصال بالخادم';
    
    if (error.code === 'ECONNABORTED') {
      errorMessage = 'انتهت مهلة الاتصال بخادم Facebook API';
      errorDetails = 'قد تكون الشبكة بطيئة أو خدمة Facebook غير متوفرة مؤقتًا. يرجى المحاولة مرة أخرى لاحقًا.';
    } else if (error.response) {
      errorMessage = `خطأ ${error.response.status}: ${error.response.data?.message || 'حدث خطأ'}`;
      if (error.response.status === 401 || error.response.status === 403) {
        errorDetails = 'قد تكون غير مصرح لك بالوصول أو انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى.';
      }
    }
    
    console.error('❌ خطأ في إنشاء تصنيف فيسبوك:', error);
    
    return {
      success: false,
      message: errorMessage,
      details: errorDetails
    };
  }
};

// ✅ ربط تصنيف/علامة بمستخدم على فيسبوك
export const associateLabelWithUser = async (labelId, psid) => {
  try {
    if (!labelId) {
      return {
        success: false,
        message: 'معرف التصنيف مطلوب'
      };
    }
    
    if (!psid || typeof psid !== 'string' || psid.trim() === '') {
      return {
        success: false,
        message: 'معرف المستخدم (PSID) مطلوب'
      };
    }
    
    const response = await api.post(`api/facebook/labels/${labelId}/associate`, { psid });
    
    if (response.data.success) {
      return {
        success: true,
        message: response.data.message
      };
    } else {
      console.error('❌ فشل في ربط التصنيف بالمستخدم:', response.data.message);
      return {
        success: false,
        message: response.data.message
      };
    }
  } catch (error) {
    let errorMessage = 'فشل في ربط التصنيف بالمستخدم';
    let errorDetails = 'حدث خطأ أثناء الاتصال بالخادم';
    
    if (error.code === 'ECONNABORTED') {
      errorMessage = 'انتهت مهلة الاتصال بخادم Facebook API';
      errorDetails = 'قد تكون الشبكة بطيئة أو خدمة Facebook غير متوفرة مؤقتًا. يرجى المحاولة مرة أخرى لاحقًا.';
    } else if (error.response) {
      errorMessage = `خطأ ${error.response.status}: ${error.response.data?.message || 'حدث خطأ'}`;
      if (error.response.status === 401 || error.response.status === 403) {
        errorDetails = 'قد تكون غير مصرح لك بالوصول أو انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى.';
      }
    }
    
    console.error('❌ خطأ في ربط التصنيف بالمستخدم:', error);
    
    return {
      success: false,
      message: errorMessage,
      details: errorDetails
    };
  }
};

// ✅ جلب تصنيفات العملاء
export const fetchCustomerLabels = async (options = {}) => {
  try {
    console.log("🏷️ جاري جلب تصنيفات العملاء...");
    
    // إعداد المعلمات
    const params = {};
    
    // توضيح أن خيار المزامنة مع فيسبوك غير مدعوم
    if (options.sync) {
      console.log("⚠️ ميزة مزامنة تصنيفات العملاء مع فيسبوك غير مدعومة من واجهة برمجة تطبيقات فيسبوك");
      console.log("ℹ️ سيتم جلب تصنيفات العملاء المخزنة محلياً فقط");
      // لا نرسل معلمة التزامن للخادم
    }
    
    // إضافة معرف العميل إذا كان محدداً
    if (options.psid) {
      params.psid = options.psid;
      console.log(`🔍 جلب تصنيفات عميل محدد: ${options.psid}`);
    }
    
    const response = await api.get('api/facebook/customer-labels', { params });
    
    if (response.data.success) {
      console.log(`✅ تم جلب تصنيفات العملاء بنجاح!`);
      return {
        success: true,
        customerLabels: response.data.customerLabels,
        message: response.data.message
      };
    } else {
      console.error('❌ فشل في جلب تصنيفات العملاء:', response.data.message);
      return {
        success: false,
        message: response.data.message,
        details: response.data.details
      };
    }
  } catch (error) {
    let errorMessage = 'فشل في جلب تصنيفات العملاء';
    let errorDetails = 'حدث خطأ أثناء الاتصال بالخادم';
    
    if (error.code === 'ECONNABORTED') {
      errorMessage = 'انتهت مهلة الاتصال بالخادم';
      errorDetails = 'قد تكون الشبكة بطيئة أو الخادم غير متوفر مؤقتًا. يرجى المحاولة مرة أخرى لاحقًا.';
    } else if (error.response) {
      errorMessage = `خطأ ${error.response.status}: ${error.response.data?.message || 'حدث خطأ'}`;
      if (error.response.status === 401 || error.response.status === 403) {
        errorDetails = 'قد تكون غير مصرح لك بالوصول أو انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى.';
      }
    }
    
    console.error('❌ خطأ في جلب تصنيفات العملاء:', error);
    
    return {
      success: false,
      message: errorMessage,
      details: errorDetails
    };
  }
};

// دوال خدمة الكلمات المفتاحية للحقول المخصصة
const createFieldKeyword = async (fieldKeywordData) => {
  try {
    const response = await api.post('/api/field-keywords', fieldKeywordData);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في إنشاء الكلمة المفتاحية للحقول:', error);
    throw formatApiError(error, 'فشل في إنشاء الكلمة المفتاحية للحقول');
  }
};

const getAllFieldKeywords = async (query = {}) => {
  try {
    const response = await api.get('/api/field-keywords', { params: query });
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في جلب الكلمات المفتاحية للحقول:', error);
    throw formatApiError(error, 'فشل في جلب الكلمات المفتاحية للحقول');
  }
};

const getFieldKeywordById = async (id) => {
  try {
    const response = await api.get(`/api/field-keywords/${id}`);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في جلب الكلمة المفتاحية للحقول:', error);
    throw formatApiError(error, 'فشل في جلب الكلمة المفتاحية للحقول');
  }
};

const updateFieldKeyword = async (id, updateData) => {
  try {
    const response = await api.put(`/api/field-keywords/${id}`, updateData);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في تحديث الكلمة المفتاحية للحقول:', error);
    throw formatApiError(error, 'فشل في تحديث الكلمة المفتاحية للحقول');
  }
};

const toggleFieldKeywordStatus = async (id) => {
  try {
    const response = await api.patch(`/api/field-keywords/${id}/toggle`);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في تغيير حالة الكلمة المفتاحية للحقول:', error);
    throw formatApiError(error, 'فشل في تغيير حالة الكلمة المفتاحية للحقول');
  }
};

const deleteFieldKeyword = async (id) => {
  try {
    const response = await api.delete(`/api/field-keywords/${id}`);
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في حذف الكلمة المفتاحية للحقول:', error);
    throw formatApiError(error, 'فشل في حذف الكلمة المفتاحية للحقول');
  }
};

const validateFieldKeywordAnswer = async (id, questionOrder, answer) => {
  try {
    const response = await api.post(`/api/field-keywords/${id}/validate`, {
      questionOrder,
      answer
    });
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في التحقق من صحة الإجابة:', error);
    throw formatApiError(error, 'فشل في التحقق من صحة الإجابة');
  }
};

// دالة لجلب جميع الحقول المخصصة
const getAllCustomFields = async () => {
  try {
    const response = await api.get('/api/custom-fields');
    return response.data;
  } catch (error) {
    console.error('❌ خطأ في جلب الحقول المخصصة:', error);
    throw formatApiError(error, 'فشل في جلب الحقول المخصصة');
  }
};

// تصدير الوظائف
export default {
  // الوظائف الموجودة مسبقاً
  fetchCustomers,
  sendBulkMessage,
  sendMarketingMessage,
  uploadImages,
  toggleOfflineMode,
  isOfflineMode,
  
  // الوظائف الجديدة
  uploadMedia,
  getAutoOptInSettings,
  updateAutoOptInSettings,
  fetchOptedInCustomers,
  getRedisSettings,
  updateRedisSettings,
  getRedisStatus,
  getBaseUrl,
  createFieldKeyword,
  getAllFieldKeywords,
  getFieldKeywordById,
  updateFieldKeyword,
  toggleFieldKeywordStatus,
  deleteFieldKeyword,
  validateFieldKeywordAnswer,
  getAllCustomFields
}; 