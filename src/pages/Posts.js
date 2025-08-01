//Posts.js
import React, { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import authService from "../services/auth";
import { Trash2, Image, AlertCircle, Check, X, Upload, Send, Film, Type, MessageSquare, XCircle } from "lucide-react";
import "./Posts.css"; // استيراد أنماط CSS

function Posts() {
  const [posts, setPosts] = useState([]);
  const [message, setMessage] = useState("");
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [mediaType, setMediaType] = useState("image"); // نوع الوسائط: صورة أو فيديو
  const [images, setImages] = useState([]); // 🔹 تخزين الصور المختارة
  const [video, setVideo] = useState(null); // 🔹 تخزين الفيديو المختار
  const [videoTitle, setVideoTitle] = useState(""); // 🔹 عنوان الفيديو
  const [selectedPosts, setSelectedPosts] = useState([]); // 🔹 قائمة المنشورات المحددة للحذف
  const [notification, setNotification] = useState({ show: false, message: "", type: "" });
  const [loading, setLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  // إضافة حالات جديدة لنافذة الرد التلقائي
  const [showAutoReplyModal, setShowAutoReplyModal] = useState(false);
  const [currentPost, setCurrentPost] = useState(null);
  const [selectedReplyTemplate, setSelectedReplyTemplate] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("facebook/posts");
      // عكس ترتيب المنشورات لعرض الأحدث أولاً
      const sortedPosts = [...response.data].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      setPosts(sortedPosts.slice(0, 10));
    } catch (error) {
      console.error("❌ خطأ في جلب المنشورات:", error);
      showNotification("حدث خطأ أثناء جلب المنشورات", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTemplates = useCallback(async () => {
    try {
      const response = await api.get("facebook/templates");
      setTemplates(response.data);
    } catch (error) {
      console.error("❌ خطأ في جلب القوالب:", error);
      showNotification("حدث خطأ أثناء جلب القوالب", "error");
    }
  }, []);

  useEffect(() => {
    fetchPosts();
    fetchTemplates();
  }, [fetchPosts, fetchTemplates]);

  // إظهار إشعار للمستخدم
  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "" });
    }, 3000);
  };

  // ✅ عند اختيار صور يتم تحديث القائمة
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImages(files); // 🔹 تخزين الملفات المختارة فقط (بدون عرض الصور)
    setVideo(null); // ✅ إعادة تعيين الفيديو عند اختيار صور
    setMediaType("image");
  };

  // ✅ عند اختيار فيديو يتم تحديثه
  const handleVideoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // التحقق من أن الملف هو فيديو
      if (!file.type.includes('video/')) {
        showNotification("يرجى اختيار ملف فيديو صالح", "error");
        return;
      }

      // التحقق من أنواع الفيديو المدعومة
      const supportedTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-ms-wmv'];
      if (!supportedTypes.includes(file.type)) {
        showNotification("تنسيق الفيديو غير مدعوم. يرجى استخدام MP4, MOV, AVI, أو WMV", "error");
        return;
      }
      
      // التحقق من حجم الفيديو (أقل من 100 ميجابايت)
      const maxSize = 100 * 1024 * 1024; // 100MB
      if (file.size > maxSize) {
        showNotification(`حجم الفيديو كبير جداً (${Math.round(file.size / (1024 * 1024))} ميجابايت). يجب أن يكون أقل من 100 ميجابايت.`, "error");
        return;
      }
      
      setVideo(file);
      setImages([]); // ✅ إعادة تعيين الصور عند اختيار فيديو
      setMediaType("video");
      
      // تعيين عنوان الفيديو افتراضيًا من اسم الملف
      const fileName = file.name.split('.').slice(0, -1).join('.');
      setVideoTitle(fileName);
    }
  };

  // ✅ حذف الفيديو المحدد
  const removeVideo = () => {
    setVideo(null);
    setVideoTitle("");
  };

  // حذف صورة من القائمة
  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  // رفع المنشور مع الصور أو الفيديو باستخدام شريط التقدم
  const uploadPostWithProgress = (formData, isVideo = false) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(percentComplete);
          console.log(`📤 تقدم الرفع: ${percentComplete}%`);
        }
      });
      
      xhr.addEventListener("load", () => {
        console.log(`✅ اكتمل الرفع. استجابة الخادم (${xhr.status}):`);
        
        try {
          const response = JSON.parse(xhr.responseText);
          console.log('استجابة الخادم:', response);
          
          if (xhr.status >= 200 && xhr.status < 300 && response) {
            // التحقق من نجاح العملية
            if (response.success === false || response.error) {
              reject(new Error(response.message || response.error || "فشل في نشر المنشور"));
            } else {
              resolve(response);
            }
          } else {
            let errorMessage = "فشل في رفع المنشور";
            if (response.error) {
              errorMessage = response.error;
            } else if (response.message) {
              errorMessage = response.message;
            }
            reject(new Error(errorMessage));
          }
        } catch (error) {
          console.error('❌ خطأ في تحليل استجابة JSON:', error);
          reject(new Error("فشل في معالجة استجابة الخادم"));
        }
      });
      
      xhr.addEventListener("error", () => {
        console.error('❌ خطأ في الشبكة عند الرفع');
        reject(new Error("حدث خطأ في الشبكة أثناء الرفع"));
      });
      
      xhr.addEventListener("abort", () => {
        console.error('❌ تم إلغاء عملية الرفع');
        reject(new Error("تم إلغاء عملية الرفع"));
      });
      
      // إعداد وإرسال الطلب
      const endpoint = isVideo ? 'facebook/upload-video' : 'facebook/create-post';
      xhr.open("POST", `${api.defaults.baseURL}${endpoint}`);
      
      // إضافة التوكن للمصادقة
      const token = authService.getToken();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      } else {
        reject(new Error("يرجى تسجيل الدخول مرة أخرى"));
        return;
      }
      
      xhr.send(formData);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // التحقق من وجود قالب فقط إذا كان هناك نص
    if (message && !selectedTemplate) {
      showNotification("يرجى اختيار قالب قبل نشر المنشور", "error");
      return;
    }

    // التحقق من وجود محتوى للنشر (نص أو وسائط)
    if (!message && mediaType === "image" && images.length === 0) {
      showNotification("يرجى إدخال نص أو إرفاق صور للمنشور", "error");
      return;
    }

    if (mediaType === "video" && !video) {
      showNotification("يرجى اختيار ملف فيديو للمنشور", "error");
      return;
    }

    // التحقق من عنوان الفيديو فقط إذا كان هناك فيديو
    if (mediaType === "video" && video && !videoTitle.trim()) {
      showNotification("يرجى إدخال عنوان للفيديو", "error");
      return;
    }

    try {
      setLoading(true);
      setIsUploading(true);
      setUploadProgress(0);
      
      const formData = new FormData();
      
      // إضافة الرسالة فقط إذا كانت موجودة
      if (message) {
        formData.append("message", message);
        // إضافة الردود فقط إذا تم اختيار قالب
        if (selectedTemplate) {
          formData.append("commentReply", selectedTemplate.commentReply || "");
          formData.append("privateMessage", selectedTemplate.privateMessage || "");
        }
      }

      // إضافة الوسائط حسب النوع
      if (mediaType === "image" && images.length > 0) {
        images.forEach((image) => {
          formData.append("images", image);
        });
        formData.append("isVideo", "false");
      } else if (mediaType === "video" && video) {
        formData.append("video", video);
        formData.append("videoTitle", videoTitle);
        formData.append("isVideo", "true");
      }

      // رفع المنشور مع مراقبة التقدم
      const response = await uploadPostWithProgress(formData, mediaType === "video");
      
      if (response && response.success) {
        setUploadProgress(100);
        showNotification(
          `تم نشر ${mediaType === "video" ? "الفيديو" : "المنشور"} بنجاح`, 
          "success"
        );
        
        // تأخير قصير لعرض 100% قبل إعادة التعيين
        setTimeout(() => {
          fetchPosts();
          resetForm();
          setIsUploading(false);
        }, 500);
      } else {
        throw new Error(response?.message || "فشل في نشر المنشور");
      }
    } catch (error) {
      console.error("فشل في نشر المنشور:", error);
      showNotification(error.message || "فشل في نشر المنشور", "error");
      setIsUploading(false);
    } finally {
      setLoading(false);
    }
  };

  // ✅ حذف منشور فردي
  const confirmDelete = (postId) => {
    setPostToDelete(postId);
    setShowConfirmation(true);
  };

  const handleDelete = async () => {
    try {
      setLoading(true);
      await api.delete(`facebook/posts/${postToDelete}`);
      showNotification("🗑️ تم حذف المنشور بنجاح", "success");
      fetchPosts();
      setShowConfirmation(false);
      setPostToDelete(null);
    } catch (error) {
      console.error("❌ فشل في حذف المنشور:", error);
      showNotification("فشل في حذف المنشور", "error");
    } finally {
      setLoading(false);
    }
  };

  // ✅ حذف منشورات متعددة
  const confirmMultiDelete = () => {
    if (selectedPosts.length === 0) {
      showNotification("يرجى تحديد منشورات للحذف", "error");
      return;
    }
    setShowConfirmation(true);
  };

  const handleMultiDelete = async () => {
    try {
      setLoading(true);
      await api.post("facebook/posts/delete-multiple", { postIds: selectedPosts });
      showNotification("🗑️ تم حذف المنشورات المحددة بنجاح", "success");
      fetchPosts();
      setSelectedPosts([]); // 🔹 إعادة تعيين التحديد
      setShowConfirmation(false);
    } catch (error) {
      console.error("❌ فشل في حذف المنشورات المحددة:", error);
      showNotification("فشل في حذف المنشورات المحددة", "error");
    } finally {
      setLoading(false);
    }
  };

  // ✅ تحديث قائمة المنشورات المحددة
  const toggleSelectPost = (postId) => {
    setSelectedPosts((prevSelected) =>
      prevSelected.includes(postId)
        ? prevSelected.filter((id) => id !== postId)
        : [...prevSelected, postId]
    );
  };

  // تحديد كل المنشورات
  const toggleSelectAll = () => {
    if (selectedPosts.length === posts.length) {
      setSelectedPosts([]);
    } else {
      setSelectedPosts(posts.map(post => post._id));
    }
  };

  // إعادة تعيين النموذج
  const resetForm = () => {
    setMessage("");
    setSelectedTemplate("");
    setImages([]);
    setVideo(null);
    setVideoTitle("");
    setMediaType("image");
    setUploadProgress(0);
    setIsUploading(false);
  };

  // استخراج معرف المنشور من الرابط
  const extractPostIdFromUrl = (permalink) => {
    if (!permalink) return null;
    
    try {
      // فحص إذا كان رابط المنشور يحتوي على /videos/ أو /posts/
      if (permalink.includes('/videos/')) {
        return permalink.split('/videos/')[1].split('?')[0];
      } else if (permalink.includes('/posts/')) {
        return permalink.split('/posts/')[1].split('?')[0];
      } else {
        // محاولة استخراج آخر جزء من الرابط
        const urlParts = permalink.split('/');
        return urlParts[urlParts.length - 1].split('?')[0];
      }
    } catch (error) {
      console.error("❌ خطأ في استخراج معرف المنشور:", error);
      return null;
    }
  };

  // فتح نافذة إضافة رد تلقائي
  const openAutoReplyModal = (post) => {
    setCurrentPost(post);
    setSelectedReplyTemplate(post.commentReply || "");
    setShowAutoReplyModal(true);
  };

  // إغلاق نافذة الرد التلقائي
  const closeAutoReplyModal = () => {
    setShowAutoReplyModal(false);
    setCurrentPost(null);
    setSelectedReplyTemplate("");
  };

  // حفظ الرد التلقائي للمنشور
  const saveAutoReply = async () => {
    if (!currentPost || !selectedReplyTemplate) {
      showNotification("يرجى اختيار قالب للرد التلقائي", "error");
      return;
    }

    try {
      setReplyLoading(true);
      
      // التحقق من وجود معرف MongoDB للمنشور
      if (!currentPost._id) {
        console.error('❌ المنشور لا يحتوي على معرف MongoDB:', currentPost);
        showNotification("خطأ: المنشور غير محفوظ في قاعدة البيانات", "error");
        return;
      }

      // العثور على القالب الكامل من قائمة القوالب
      const selectedTemplate = templates.find(template => template.commentReply === selectedReplyTemplate);
      
      if (!selectedTemplate) {
        console.error('❌ لم يتم العثور على القالب المحدد:', selectedReplyTemplate);
        showNotification("خطأ: لم يتم العثور على القالب المحدد", "error");
        return;
      }
      
      console.log(`🔄 محاولة تحديث الرد التلقائي للمنشور: ${currentPost._id} باستخدام القالب:`, selectedTemplate);
      
      // استخدام معرف المنشور الداخلي (_id) وإرسال القالب الكامل
      const response = await api.post(`facebook/posts/${currentPost._id}/update-reply`, {
        commentReply: selectedTemplate.commentReply,
        privateMessage: selectedTemplate.privateMessage
      });
      
      if (response.data.success) {
        // تحديث المنشور في القائمة المحلية
        setPosts(posts.map(post => {
          if (post._id === currentPost._id) {
            return { 
              ...post, 
              commentReply: selectedTemplate.commentReply,
              privateMessage: selectedTemplate.privateMessage
            };
          }
          return post;
        }));
        
        showNotification("✅ تم حفظ الرد التلقائي بنجاح", "success");
        closeAutoReplyModal();
      } else {
        throw new Error(response.data.message || "فشل في حفظ الرد التلقائي");
      }
    } catch (error) {
      console.error("❌ خطأ في حفظ الرد التلقائي:", error);
      
      // تحسين رسالة الخطأ المعروضة للمستخدم
      let errorMessage = "فشل في حفظ الرد التلقائي";
      
      if (error.response) {
        // الخطأ من الخادم
        errorMessage = error.response.data?.message || errorMessage;
      } else if (error.message) {
        // خطأ محلي
        errorMessage = error.message;
      }
      
      showNotification(errorMessage, "error");
    } finally {
      setReplyLoading(false);
    }
  };

  // إضافة دالة إلغاء الرد التلقائي
  const handleCancelAutoReply = async (postId) => {
    try {
      setReplyLoading(true);
      const response = await api.post(`facebook/posts/${postId}/cancel-reply`);
      
      if (response.data.success) {
        // تحديث حالة المنشور في القائمة
        setPosts(posts.map(post => 
          post._id === postId 
            ? { ...post, commentReply: '', privateMessage: '' }
            : post
        ));
        showNotification("تم إلغاء الرد التلقائي بنجاح", "success");
      }
    } catch (error) {
      console.error("❌ خطأ في إلغاء الرد التلقائي:", error);
      showNotification(error.response?.data?.message || "حدث خطأ أثناء إلغاء الرد التلقائي", "error");
    } finally {
      setReplyLoading(false);
    }
  };

  return (
    <div className="posts-container">
      {/* نظام الإشعارات */}
      {notification.show && (
        <div className={`notification ${notification.type}`}>
          {notification.type === "success" ? <Check size={18} /> : <AlertCircle size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      <div className="page-header">
        <h2>إدارة المنشورات</h2>
        <p>إنشاء ونشر المنشورات مع ردود تلقائية</p>
      </div>
      
      {/* 🔹 نموذج إنشاء منشور جديد */}
      <div className="post-form-container">
        <div className="form-header">
          <h3>إضافة منشور جديد</h3>
        </div>

        <form className="post-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="message">نص المنشور</label>
            <textarea 
              id="message"
              value={message} 
              onChange={(e) => setMessage(e.target.value)} 
              placeholder="اكتب محتوى المنشور هنا..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="template">اختر قالب الرد</label>
            <select 
              id="template"
              value={selectedTemplate ? selectedTemplate.title : ""} 
              onChange={(e) => {
                const selected = templates.find(template => template.title === e.target.value);
                if (selected) {
                  setSelectedTemplate(selected);
                }
              }} 
              required
            >
              <option value="">-- اختر قالب --</option>
              {templates.map((template) => (
                <option key={template._id} value={template.title}>
                  {template.title}
                </option>
              ))}
            </select>
          </div>

          {/* 🔹 اختيار نوع الوسائط */}
          <div className="media-type-selector">
            <div className="media-type-header">نوع الوسائط:</div>
            <div className="media-type-options">
              <div
                className={`media-type-option ${mediaType === "image" ? "active" : ""}`}
                onClick={() => setMediaType("image")}
              >
                <Image size={18} />
                <span>صور</span>
              </div>
              <div
                className={`media-type-option ${mediaType === "video" ? "active" : ""}`}
                onClick={() => setMediaType("video")}
              >
                <Film size={18} />
                <span>فيديو</span>
              </div>
            </div>
          </div>

          {/* 🔹 خيارات تحميل الوسائط حسب النوع */}
          {mediaType === "image" ? (
            /* رفع الصور */
            <div className="form-group">
              <label className="upload-label" htmlFor="images">
                <div className="upload-btn">
                  <Upload size={18} />
                  <span>رفع صور (اختياري)</span>
                </div>
                <input 
                  id="images"
                  type="file" 
                  className="file-input" 
                  accept="image/*" 
                  multiple 
                  onChange={handleImageChange} 
                />
              </label>
              
              {images.length > 0 && (
                <div className="images-preview">
                  {images.map((image, index) => (
                    <div className="image-item" key={index}>
                      <div className="image-name">
                        <Image size={16} />
                        <span>{image.name}</span>
                      </div>
                      <button 
                        type="button" 
                        className="remove-image" 
                        onClick={() => removeImage(index)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* رفع الفيديو */
            <>
              <div className="form-group">
                <label className="upload-label" htmlFor="video">
                  <div className="upload-btn video-upload-btn">
                    <Upload size={18} />
                    <span>رفع فيديو</span>
                  </div>
                  <input 
                    id="video"
                    type="file" 
                    className="file-input" 
                    accept="video/mp4,video/quicktime,video/x-msvideo,video/x-ms-wmv"
                    onChange={handleVideoChange} 
                  />
                </label>
                
                {/* إرشادات تحميل الفيديو */}
                <div className="video-guidelines">
                  <p>🎬 متطلبات الفيديو:</p>
                  <ul>
                    <li>الصيغ المدعومة: MP4, MOV, AVI, WMV</li>
                    <li>الحجم الأقصى: 100 ميجابايت</li>
                    <li>مدة الفيديو المثالية: أقل من 10 دقائق</li>
                  </ul>
                </div>
                
                {video && (
                  <div className="video-preview">
                    <div className="video-info">
                      <div className="video-name">
                        <Film size={16} />
                        <span>{video.name}</span>
                      </div>
                      <button 
                        type="button" 
                        className="remove-video" 
                        onClick={removeVideo}
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="video-size">
                      <span>الحجم: {(video.size / (1024 * 1024)).toFixed(2)} ميجابايت</span>
                    </div>
                  </div>
                )}
              </div>

              {/* حقل عنوان الفيديو */}
              {video && (
                <div className="form-group">
                  <label htmlFor="videoTitle">
                    <Type size={16} />
                    <span>عنوان الفيديو</span>
                  </label>
                  <input
                    id="videoTitle"
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="أدخل عنوان الفيديو"
                    required
                  />
                </div>
              )}
            </>
          )}

          {/* شريط التقدم */}
          {isUploading && (
            <div className="upload-progress-container">
              <div className="upload-progress-label">
                <span>جاري رفع {mediaType === "video" ? "الفيديو" : "المنشور"}...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="upload-progress-bar">
                <div 
                  className="upload-progress-fill" 
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          )}

          <button className="submit-btn" type="submit" disabled={loading}>
            {loading && !isUploading ? (
              <span className="loading-spinner"></span>
            ) : (
              <>
                <Send size={18} />
                <span>نشر {mediaType === "video" ? "الفيديو" : "المنشور"}</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* 🔹 عرض المنشورات المنشورة */}
      <div className="posts-section">
        <div className="section-header">
          <h3>آخر المنشورات</h3>
          {selectedPosts.length > 0 && (
            <button className="multi-delete-btn" onClick={confirmMultiDelete}>
              <Trash2 size={16} />
              <span>حذف المحدد ({selectedPosts.length})</span>
            </button>
          )}
        </div>
        
        {loading && !isUploading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>جاري تحميل المنشورات...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="empty-state">
            <p>لا توجد منشورات حتى الآن</p>
            <p>قم بإنشاء منشور جديد باستخدام النموذج أعلاه</p>
          </div>
        ) : (
          <div className="posts-table-container">
            <table className="posts-table">
              <thead>
                <tr>
                  <th className="select-column">
                    <input
                      type="checkbox"
                      checked={selectedPosts.length === posts.length && posts.length > 0}
                      onChange={toggleSelectAll}
                      className="select-checkbox"
                    />
                  </th>
                  <th>المنشور</th>
                  <th>معرف المنشور</th>
                  <th>الرد التلقائي</th>
                  <th>التحكم</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post._id} className={selectedPosts.includes(post._id) ? "selected-row" : ""}>
                    <td className="select-column">
                      <input
                        type="checkbox"
                        checked={selectedPosts.includes(post._id)}
                        onChange={() => toggleSelectPost(post._id)}
                        className="select-checkbox"
                      />
                    </td>
                    <td className="message-column">
                      <div className="post-message">{post.message}</div>
                      {post.imageUrl && (
                        <div className="post-content">
                          <div className="post-thumbnail">
                            <img src={post.imageUrl} alt="صورة المنشور" />
                          </div>
                          <div className="post-images-count">
                            <Image size={14} />
                            <span>صورة مرفقة</span>
                          </div>
                        </div>
                      )}
                      {post.isVideo && (
                        <div className="post-video-indicator">
                          <Film size={14} />
                          <span>فيديو</span>
                        </div>
                      )}
                      {post.permalink && (
                        <div className="post-permalink">
                          <a 
                            href={post.permalink} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="facebook-link"
                          >
                            عرض على فيسبوك
                          </a>
                        </div>
                      )}
                      {post.createdAt && (
                        <div className="post-date">
                          <span>تاريخ النشر: {(() => {
                            const date = new Date(post.createdAt);
                            const formatter = new Intl.DateTimeFormat('en-GB', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: false
                            });
                            return formatter.format(date);
                          })()}</span>
                        </div>
                      )}
                    </td>
                    <td className="post-id-column">
                      {post.permalink ? (
                        (() => {
                          // استخراج معرف المنشور من الرابط
                          let postId = "";
                          try {
                            // فحص إذا كان رابط المنشور يحتوي على /videos/ أو /posts/
                            if (post.permalink.includes('/videos/')) {
                              postId = post.permalink.split('/videos/')[1].split('?')[0];
                            } else if (post.permalink.includes('/posts/')) {
                              postId = post.permalink.split('/posts/')[1].split('?')[0];
                            } else {
                              // محاولة استخراج آخر جزء من الرابط
                              const urlParts = post.permalink.split('/');
                              postId = urlParts[urlParts.length - 1].split('?')[0];
                            }
                          } catch (error) {
                            console.error("❌ خطأ في استخراج معرف المنشور:", error);
                            postId = "غير متوفر";
                          }
                          return (
                            <div className="post-id-value">{postId}</div>
                          );
                        })()
                      ) : (
                        <span className="not-available">غير متوفر</span>
                      )}
                    </td>
                    <td className="reply-column">
                      {post.commentReply && post.commentReply !== 'شكراً لتعليقك!' ? (
                        post.commentReply
                      ) : (
                        <span className="no-reply">لا يوجد رد تلقائي</span>
                      )}
                    </td>
                    <td className="action-column">
                      <div className="action-buttons">
                        <button 
                          className="auto-reply-btn"
                          onClick={() => openAutoReplyModal(post)}
                          title="إضافة رد تلقائي"
                        >
                          <MessageSquare size={18} />
                        </button>
                        
                        {/* زر إلغاء الرد التلقائي - يظهر فقط إذا كان هناك رد تلقائي مفعل */}
                        {post.commentReply && (
                          <button
                            className="cancel-reply-btn"
                            onClick={() => handleCancelAutoReply(post._id)}
                            title="إلغاء الرد التلقائي"
                            disabled={replyLoading}
                          >
                            <XCircle size={18} />
                          </button>
                        )}

                        <button 
                          className="delete-btn" 
                          onClick={() => confirmDelete(post._id)}
                          title="حذف المنشور"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* مربع حوار تأكيد الحذف */}
      {showConfirmation && (
        <div className="confirmation-overlay">
          <div className="confirmation-dialog">
            <h4>تأكيد الحذف</h4>
            {postToDelete ? (
              <p>هل أنت متأكد من رغبتك في حذف هذا المنشور؟ لا يمكن التراجع عن هذا الإجراء.</p>
            ) : (
              <p>هل أنت متأكد من رغبتك في حذف المنشورات المحددة ({selectedPosts.length})؟ لا يمكن التراجع عن هذا الإجراء.</p>
            )}
            <div className="dialog-actions">
              <button className="cancel-action" onClick={() => setShowConfirmation(false)}>
                إلغاء
              </button>
              <button 
                className="confirm-action" 
                onClick={postToDelete ? handleDelete : handleMultiDelete}
                disabled={loading}
              >
                {loading ? "جاري الحذف..." : "نعم، حذف"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مربع حوار إضافة رد تلقائي */}
      {showAutoReplyModal && currentPost && (
        <div className="confirmation-overlay">
          <div className="confirmation-dialog auto-reply-dialog">
            <h4>إضافة رد تلقائي للمنشور</h4>
            
            <div className="dialog-content">
              <div className="current-post-info">
                <p className="post-id-label">معرف المنشور: 
                  <span className="post-id-value">
                    {extractPostIdFromUrl(currentPost.permalink) || "غير متوفر"}
                  </span>
                </p>
                <p className="post-excerpt">{currentPost.message}</p>
              </div>
              
              <div className="form-group">
                <label htmlFor="replyTemplate">اختر قالب الرد التلقائي</label>
                <select 
                  id="replyTemplate"
                  className="reply-template-select"
                  value={selectedReplyTemplate} 
                  onChange={(e) => setSelectedReplyTemplate(e.target.value)}
                >
                  <option value="">-- اختر قالب الرد --</option>
                  {templates.map((template) => (
                    <option key={template._id} value={template.commentReply}>
                      {template.title}
                    </option>
                  ))}
                </select>
                {selectedReplyTemplate && (
                  <div className="selected-reply-preview">
                    <div className="preview-section">
                      <h5>الرد على التعليق:</h5>
                      <p className="preview-text">{selectedReplyTemplate}</p>
                    </div>
                    <div className="preview-section">
                      <h5>الرسالة الخاصة:</h5>
                      <p className="preview-text">
                        {templates.find(t => t.commentReply === selectedReplyTemplate)?.privateMessage}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="dialog-actions">
              <button className="cancel-action" onClick={closeAutoReplyModal}>
                إلغاء
              </button>
              <button 
                className="confirm-action save-reply-btn" 
                onClick={saveAutoReply}
                disabled={replyLoading || !selectedReplyTemplate}
              >
                {replyLoading ? "جاري الحفظ..." : "حفظ الرد التلقائي"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Posts;
