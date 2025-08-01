import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import authService from "../services/auth";
import { Plus, Trash2, Edit, AlertCircle, Check, Search, ToggleLeft, ToggleRight, X, Shield, Lock } from "lucide-react";
import "./Keywords.css";
import { 
  SearchIcon, 
  EditIcon, 
  DeleteIcon, 
  LoadingIcon,
  CheckIcon,
  AlertIcon,
  CloseIcon,
  ToggleIcon 
} from '../components/icons';
import ImageUploader from '../components/ImageUploader';

function Keywords() {
  const navigate = useNavigate();
  const [keywords, setKeywords] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [matchType, setMatchType] = useState("contains");
  const [response, setResponse] = useState({
    text: "",
    mediaType: "none",
    mediaUrls: [] // استخدام مصفوفة للصور في كل الحالات
  });
  const [newImageUrl, setNewImageUrl] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: "", type: "" });
  const [loading, setLoading] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmDialog, setConfirmDialog] = useState({ show: false, keywordId: null });
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // إظهار إشعار
  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "" });
    }, 3000);
  };

  // جلب الكلمات المفتاحية - تم تغليفها بـ useCallback
  const fetchKeywords = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("keywords");
      
      // تحويل البيانات القديمة إلى النموذج الجديد
      const updatedKeywords = response.data.map(kw => {
        // إذا كان النوع صورة واحدة، نقوم بتحويلها إلى مصفوفة
        if (kw.response.mediaType === 'image' && kw.response.mediaUrl) {
          return {
            ...kw,
            response: {
              ...kw.response,
              mediaType: 'multiple_images', // تغيير نوع الوسائط إلى "صور متعددة"
              mediaUrls: [kw.response.mediaUrl], // تحويل الرابط الواحد إلى مصفوفة
            }
          };
        } 
        // لا نحتاج إلى تعديل إضافي للصور المتعددة حيث أن النوع مناسب بالفعل
        
        // إرجاع الكلمة المفتاحية كما هي إذا كانت من نوع آخر
        return kw;
      });
      
      setKeywords(updatedKeywords);
    } catch (error) {
      if (error.response && error.response.status === 401) {
        showNotification("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى", "error");
        setTimeout(() => authService.logout(), 2000);
      } else {
        showNotification("حدث خطأ أثناء جلب الكلمات المفتاحية", "error");
        console.error("خطأ جلب الكلمات المفتاحية:", error);
      }
    } finally {
      setLoading(false);
    }
  }, []);  // dependency array is empty to avoid infinite loop

  // التحقق من المصادقة
  useEffect(() => {
    const checkAuth = async () => {
      setLoadingAuth(true);
      try {
        const token = authService.getToken();
        if (!token) {
          showNotification("الرجاء تسجيل الدخول للوصول إلى هذه الصفحة", "error");
          navigate('/login');
          return;
        }
        
        if (authService.isTokenExpired(token)) {
          showNotification("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى", "error");
          authService.logout();
          return;
        }
        
        setIsAuthenticated(true);
        fetchKeywords();
      } catch (error) {
        showNotification("حدث خطأ في التحقق من صلاحية الجلسة", "error");
        console.error("خطأ المصادقة:", error);
      } finally {
        setLoadingAuth(false);
      }
    };
    
    checkAuth();
  }, [navigate, fetchKeywords]);  // fetchKeywords is now memoized with useCallback

  // إعادة تعيين النموذج
  const resetForm = () => {
    setKeyword("");
    setMatchType("contains");
    setResponse({
      text: "",
      mediaType: "none",
      mediaUrls: []
    });
    setNewImageUrl("");
    setEditingId(null);
    setIsEditing(false);
  };

  // إضافة رابط صورة جديد إلى المصفوفة
  const addImageUrl = () => {
    if (newImageUrl.trim() === "") return;
    
    setResponse({
      ...response,
      mediaUrls: [...response.mediaUrls, newImageUrl]
    });
    setNewImageUrl("");
  };

  // إزالة رابط صورة من المصفوفة
  const removeImageUrl = (index) => {
    const updatedUrls = [...response.mediaUrls];
    updatedUrls.splice(index, 1);
    setResponse({
      ...response,
      mediaUrls: updatedUrls
    });
  };

  // معالجة الصور المرفوعة من خلال مكون رفع الصور
  const handleUploadedImages = (uploadedImages) => {
    // تحديث الصور بغض النظر عن عددها
    setResponse({
      ...response,
      mediaUrls: [...response.mediaUrls, ...uploadedImages.map(img => img.url)]
    });
  };

  // معالجة الإرسال
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // التحقق من المصادقة قبل إرسال الطلب
    if (!isAuthenticated) {
      showNotification("يجب تسجيل الدخول أولا", "error");
      return;
    }
    
    // تعديل نوع الوسائط إذا كان "images" ليتوافق مع الباك إند
    const modifiedResponse = {...response};
    
    if (modifiedResponse.mediaType === 'images') {
      modifiedResponse.mediaType = 'multiple_images';
    }
    
    const keywordData = {
      keyword,
      matchType,
      response: modifiedResponse,
      isActive: true,
      langCode: 'ar'
    };
    
    try {
      if (isEditing) {
        await api.put(`keywords/${editingId}`, keywordData);
        showNotification("تم تحديث الكلمة المفتاحية بنجاح", "success");
      } else {
        await api.post("keywords", keywordData);
        showNotification("تم إضافة الكلمة المفتاحية بنجاح", "success");
      }
      
      resetForm();
      fetchKeywords();
    } catch (error) {
      console.error("خطأ: ", error);
      
      // التحقق من حالة انتهاء الجلسة
      if (error.response && error.response.status === 401) {
        showNotification("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى", "error");
        setTimeout(() => authService.logout(), 2000);
        return;
      }
      
      let errorMsg = error.response?.data?.message || "حدث خطأ في العملية";
      showNotification(errorMsg, "error");
    }
  };

  // تحميل بيانات التعديل
  const handleEdit = (kw) => {
    // التحقق من المصادقة قبل التعديل
    if (!isAuthenticated) {
      showNotification("يجب تسجيل الدخول أولا", "error");
      return;
    }
    
    // تعديل البيانات لتتناسب مع النموذج الجديد
    let updatedResponse = {...kw.response};
    
    // تحويل أي صورة واحدة إلى مصفوفة
    if (kw.response.mediaType === 'image' && kw.response.mediaUrl) {
      updatedResponse = {
        ...updatedResponse,
        mediaType: 'multiple_images',
        mediaUrls: [kw.response.mediaUrl]
      };
    }
    // تحويل صور متعددة إلى النوع الجديد - هذه الخطوة لم تعد ضرورية
    
    setKeyword(kw.keyword);
    setMatchType(kw.matchType);
    setResponse(updatedResponse);
    setEditingId(kw._id);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // تأكيد الحذف
  const confirmDelete = (id) => {
    // التحقق من المصادقة قبل الحذف
    if (!isAuthenticated) {
      showNotification("يجب تسجيل الدخول أولا", "error");
      return;
    }
    
    setDeleteId(id);
    setShowConfirmation(true);
  };

  // حذف كلمة مفتاحية
  const handleDelete = async () => {
    try {
      await api.delete(`keywords/${deleteId}`);
      showNotification("تم حذف الكلمة المفتاحية بنجاح", "success");
      fetchKeywords();
      setShowConfirmation(false);
    } catch (error) {
      if (error.response && error.response.status === 401) {
        showNotification("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى", "error");
        setTimeout(() => authService.logout(), 2000);
      } else {
        showNotification("حدث خطأ أثناء حذف الكلمة المفتاحية", "error");
      }
    }
  };

  // تبديل حالة التفعيل
  const toggleKeywordStatus = async (id, currentStatus) => {
    // التحقق من المصادقة قبل تبديل الحالة
    if (!isAuthenticated) {
      showNotification("يجب تسجيل الدخول أولا", "error");
      return;
    }
    
    try {
      await api.patch(`keywords/${id}/toggle`);
      fetchKeywords();
      showNotification(
        `تم ${currentStatus ? 'تعطيل' : 'تفعيل'} الكلمة المفتاحية بنجاح`,
        "success"
      );
    } catch (error) {
      if (error.response && error.response.status === 401) {
        showNotification("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى", "error");
        setTimeout(() => authService.logout(), 2000);
      } else {
        showNotification("حدث خطأ أثناء تغيير حالة الكلمة المفتاحية", "error");
      }
    }
  };

  // تصفية الكلمات المفتاحية
  const filteredKeywords = keywords.filter(kw => {
    const searchLower = searchTerm.toLowerCase();
    return (
      kw.keyword.toLowerCase().includes(searchLower) ||
      kw.response.text.toLowerCase().includes(searchLower) ||
      (kw.response.mediaType === 'images' && 
        kw.response.mediaUrls && 
        kw.response.mediaUrls.some(url => url.toLowerCase().includes(searchLower)))
    );
  });

  return (
    <div className="keywords-container">
      {/* نظام الإشعارات */}
      {notification.show && (
        <div className={`notification ${notification.type}`}>
          {notification.type === "success" ? <Check size={18} /> : <AlertCircle size={18} />}
          <span>{notification.message}</span>
          <button onClick={() => setNotification({ show: false, message: "", type: "" })} className="close-btn">
            <CloseIcon />
          </button>
        </div>
      )}

      <div className="page-header">
        <h2>إدارة الكلمات المفتاحية</h2>
        <p>إنشاء وتعديل الردود التلقائية على الكلمات المفتاحية</p>
        {loading && <LoadingIcon />}
      </div>

      {/* نموذج إضافة/تعديل كلمة مفتاحية */}
      <div className="keyword-form-container">
        <div className="form-header">
          <h3>{isEditing ? "تعديل كلمة مفتاحية" : "إضافة كلمة مفتاحية جديدة"}</h3>
          {isEditing && (
            <button className="cancel-btn" onClick={resetForm}>
              إلغاء التعديل
            </button>
          )}
        </div>

        <form className="keyword-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="keyword">الكلمة المفتاحية</label>
            <input
              type="text"
              id="keyword"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="أدخل الكلمة المفتاحية"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="matchType">نوع المطابقة</label>
            <select
              id="matchType"
              value={matchType}
              onChange={(e) => setMatchType(e.target.value)}
            >
              <option value="contains">يحتوي على</option>
              <option value="exact">تطابق تام</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="responseText">نص الرد</label>
            <textarea
              id="responseText"
              value={response.text}
              onChange={(e) => setResponse({ ...response, text: e.target.value })}
              placeholder="أدخل نص الرد"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="mediaType">نوع الوسائط</label>
            <select
              id="mediaType"
              value={response.mediaType}
              onChange={(e) => setResponse({ ...response, mediaType: e.target.value })}
            >
              <option value="none">بدون وسائط</option>
              <option value="multiple_images">الصور</option>
              <option value="video">فيديو</option>
              <option value="audio">صوت</option>
            </select>
          </div>

          {response.mediaType === "multiple_images" && (
            <div className="form-group">
              <label>الصور</label>
              
              <div className="images-section">
                {/* مكون رفع الصور يظهر مباشرة */}
                <div className="uploader-section">
                  <h4>رفع صور من الجهاز</h4>
                  <div className="uploader-container">
                    <ImageUploader 
                      onImagesUploaded={handleUploadedImages}
                      maxImages={40}
                    />
                  </div>
                </div>
                
                <div className="section-divider">
                  <span>أو</span>
                </div>
                
                {/* قسم إضافة روابط الصور */}
                <div className="url-section">
                  <h4>إضافة روابط الصور يدوياً</h4>
                  <div className="multiple-images-container">
                    <div className="add-image-url">
                      <input
                        type="url"
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        placeholder="أدخل رابط الصورة"
                      />
                      <button 
                        type="button" 
                        className="add-image-btn"
                        onClick={addImageUrl}
                      >
                        إضافة
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* عرض الصور المضافة */}
              <div className="selected-images-section">
                <h4>الصور المضافة ({response.mediaUrls.length})</h4>
                {response.mediaUrls.length > 0 ? (
                  <div className="image-urls-list">
                    {response.mediaUrls.map((url, index) => (
                      <div key={index} className="image-url-item">
                        <img src={url} alt={`صورة ${index + 1}`} className="url-image-thumbnail" />
                        <span className="image-url-text">{url}</span>
                        <button 
                          type="button" 
                          className="remove-image-btn"
                          onClick={() => removeImageUrl(index)}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-images-message">لم يتم إضافة صور بعد</div>
                )}
              </div>
            </div>
          )}

          {(response.mediaType === "video" || response.mediaType === "audio") && (
            <div className="form-group">
              <label htmlFor="mediaUrl">رابط الوسائط</label>
              <input
                type="url"
                id="mediaUrl"
                value={response.mediaUrl || ""}
                onChange={(e) => setResponse({ ...response, mediaUrl: e.target.value })}
                placeholder="أدخل رابط الوسائط"
                required
              />
            </div>
          )}

          <button className="submit-btn" type="submit">
            <Plus size={18} />
            <span>{isEditing ? "تحديث الكلمة المفتاحية" : "إضافة كلمة مفتاحية"}</span>
          </button>
        </form>
      </div>

      {/* البحث في الكلمات المفتاحية */}
      <div className="search-container">
        <div className="search-input">
          <SearchIcon />
          <input
            type="text"
            placeholder="ابحث في الكلمات المفتاحية..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button 
              className="clear-search" 
              onClick={() => setSearchTerm('')}
              title="مسح البحث"
            >
              <X size={16} />
            </button>
          )}
        </div>
        {searchTerm && (
          <div className="search-info">
            تم العثور على {filteredKeywords.length} نتيجة لـ "{searchTerm}"
          </div>
        )}
      </div>

      {/* عرض الكلمات المفتاحية */}
      <div className="keywords-section">
        <h3>الكلمات المفتاحية المحفوظة</h3>
        
        {loading ? (
          <div className="loading">جاري التحميل...</div>
        ) : filteredKeywords.length === 0 ? (
          <div className="empty-state">
            <p>لا توجد كلمات مفتاحية محفوظة</p>
            <p>قم بإضافة كلمة مفتاحية جديدة باستخدام النموذج أعلاه</p>
          </div>
        ) : (
          <div className="keywords-grid">
            {filteredKeywords.map((kw) => (
              <div className={`keyword-card ${!kw.isActive ? 'inactive' : ''}`} key={kw._id}>
                <div className="keyword-card-header">
                  <h4>{kw.keyword}</h4>
                  <div className="keyword-actions">
                    <button
                      className="toggle-btn"
                      onClick={() => toggleKeywordStatus(kw._id, kw.isActive)}
                      title={kw.isActive ? "تعطيل" : "تفعيل"}
                    >
                      <ToggleIcon isActive={kw.isActive} />
                    </button>
                    <button
                      className="edit-btn"
                      onClick={() => handleEdit(kw)}
                      title="تعديل"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      className="delete-btn"
                      onClick={() => confirmDelete(kw._id)}
                      title="حذف"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="keyword-content">
                  <div className="content-section">
                    <span className="badge">{kw.matchType === 'exact' ? 'تطابق تام' : 'يحتوي على'}</span>
                    <span className="badge">العربية</span>
                    {!kw.isActive && <span className="badge inactive">معطل</span>}
                  </div>
                  <div className="content-section">
                    <h5>نص الرد</h5>
                    <p>{kw.response.text}</p>
                  </div>

                  {kw.response.mediaType === 'multiple_images' && kw.response.mediaUrls && kw.response.mediaUrls.length > 0 && (
                    <div className="content-section">
                      <h5>الصور المرفقة ({kw.response.mediaUrls.length})</h5>
                      <div className="media-gallery">
                        {kw.response.mediaUrls.map((url, index) => (
                          <a href={url} target="_blank" rel="noopener noreferrer" key={index} className="gallery-item">
                            <img src={url} alt={`صورة ${index + 1}`} />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {(kw.response.mediaType === 'video' || kw.response.mediaType === 'audio') && kw.response.mediaUrl && (
                    <div className="content-section">
                      <h5>الوسائط المرفقة</h5>
                      <p>
                        {kw.response.mediaType === 'video' && 'فيديو: '}
                        {kw.response.mediaType === 'audio' && 'صوت: '}
                        <a href={kw.response.mediaUrl} target="_blank" rel="noopener noreferrer">
                          عرض الملف
                        </a>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* مربع حوار تأكيد الحذف */}
      {showConfirmation && (
        <div className="confirmation-overlay">
          <div className="confirmation-dialog">
            <h4>تأكيد الحذف</h4>
            <p>هل أنت متأكد من رغبتك في حذف هذه الكلمة المفتاحية؟ لا يمكن التراجع عن هذا الإجراء.</p>
            <div className="dialog-actions">
              <button className="cancel-action" onClick={() => setShowConfirmation(false)}>
                إلغاء
              </button>
              <button className="confirm-action" onClick={handleDelete}>
                نعم، احذف الكلمة المفتاحية
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDialog.show && (
        <div className="confirm-dialog-overlay">
          <div className="confirm-dialog">
            <h3>تأكيد الحذف</h3>
            <p>هل أنت متأكد من رغبتك في حذف هذه الكلمة المفتاحية؟ لا يمكن التراجع عن هذا الإجراء.</p>
            <div className="dialog-actions">
              <button
                onClick={() => {
                  setDeleteId(confirmDialog.keywordId);
                  handleDelete();
                  setConfirmDialog({ show: false, keywordId: null });
                }}
                className="confirm-btn"
                disabled={loading}
              >
                {loading ? <LoadingIcon /> : 'حذف'}
              </button>
              <button
                onClick={() => setConfirmDialog({ show: false, keywordId: null })}
                className="cancel-btn"
                disabled={loading}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Keywords; 