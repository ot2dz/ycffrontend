import React, { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { Plus, Trash2, Edit, AlertCircle, Check } from "lucide-react";
import "./Templates.css"; // استيراد أنماط CSS الجديدة

function Templates() {
  const [templates, setTemplates] = useState([]);
  const [title, setTitle] = useState("");
  const [commentReply, setCommentReply] = useState("");
  const [privateMessage, setPrivateMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: "", type: "" });
  const [loading, setLoading] = useState(false);

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("facebook/templates");
      setTemplates(response.data);
    } catch (error) {
      console.error("Error fetching templates:", error);
      showNotification("حدث خطأ أثناء جلب القوالب", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  // 🔹 إظهار إشعار للمستخدم
  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "" });
    }, 3000);
  };

  // 🔹 إرسال القالب الجديد إلى API
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await api.put(`facebook/templates/${editingId}`, {
          title,
          commentReply,
          privateMessage,
        });
        showNotification("تم تحديث القالب بنجاح", "success");
        resetForm();
      } else {
        await api.post("facebook/templates", {
          title,
          commentReply,
          privateMessage,
        });
        showNotification("تم إنشاء القالب بنجاح", "success");
        resetForm();
      }
      fetchTemplates();
    } catch (error) {
      console.error("❌ فشل في العملية:", error);
      showNotification("فشلت العملية، يرجى المحاولة مرة أخرى", "error");
    }
  };

  // 🔹 إعادة تعيين النموذج
  const resetForm = () => {
    setTitle("");
    setCommentReply("");
    setPrivateMessage("");
    setEditingId(null);
    setIsEditing(false);
  };

  // 🔹 تحميل القالب للتعديل
  const handleEdit = (template) => {
    setTitle(template.title);
    setCommentReply(template.commentReply);
    setPrivateMessage(template.privateMessage);
    setEditingId(template._id);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // 🔹 فتح مربع حوار التأكيد للحذف
  const confirmDelete = (id) => {
    setDeleteId(id);
    setShowConfirmation(true);
  };

  // 🔹 حذف القالب من قاعدة البيانات
  const handleDelete = async () => {
    try {
      await api.delete(`facebook/templates/${deleteId}`);
      showNotification("تم حذف القالب بنجاح", "success");
      fetchTemplates();
      setShowConfirmation(false);
    } catch (error) {
      console.error("❌ فشل في حذف القالب:", error);
      showNotification("فشل في حذف القالب", "error");
    }
  };

  return (
    <div className="templates-container">
      {/* 🔹 نظام الإشعارات */}
      {notification.show && (
        <div className={`notification ${notification.type}`}>
          {notification.type === "success" ? <Check size={18} /> : <AlertCircle size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      <div className="page-header">
        <h2>إدارة القوالب</h2>
        <p>إنشاء وتعديل قوالب الردود التلقائية</p>
      </div>
      
      {/* 🔹 نموذج إضافة/تعديل قالب */}
      <div className="template-form-container">
        <div className="form-header">
          <h3>{isEditing ? "تعديل القالب" : "إضافة قالب جديد"}</h3>
          {isEditing && (
            <button className="cancel-btn" onClick={resetForm}>
              إلغاء التعديل
            </button>
          )}
        </div>

        <form className="template-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">عنوان القالب</label>
            <input 
              type="text" 
              id="title"
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="أدخل عنوان قصير وواضح للقالب"
              required 
            />
          </div>

          <div className="form-group">
            <label htmlFor="commentReply">الرد التلقائي على التعليقات</label>
            <textarea 
              id="commentReply"
              value={commentReply} 
              onChange={(e) => setCommentReply(e.target.value)} 
              placeholder="أدخل نص الرد التلقائي على التعليقات"
              required 
            />
          </div>

          <div className="form-group">
            <label htmlFor="privateMessage">الرسالة الخاصة</label>
            <textarea 
              id="privateMessage"
              value={privateMessage} 
              onChange={(e) => setPrivateMessage(e.target.value)} 
              placeholder="أدخل نص الرسالة الخاصة"
              required 
            />
          </div>

          <button className="submit-btn" type="submit">
            <Plus size={18} />
            <span>{isEditing ? "تحديث القالب" : "إضافة القالب"}</span>
          </button>
        </form>
      </div>

      {/* 🔹 عرض القوالب المحفوظة */}
      <div className="templates-section">
        <h3>القوالب المحفوظة</h3>
        
        {templates.length === 0 ? (
          <div className="empty-state">
            <p>لا توجد قوالب محفوظة حتى الآن</p>
            <p>قم بإنشاء قالب جديد باستخدام النموذج أعلاه</p>
          </div>
        ) : (
          <div className="templates-grid">
            {templates.map((template) => (
              <div className="template-card" key={template._id}>
                <div className="template-card-header">
                  <h4>{template.title}</h4>
                  <div className="template-actions">
                    <button className="edit-btn" onClick={() => handleEdit(template)}>
                      <Edit size={16} />
                    </button>
                    <button className="delete-btn" onClick={() => confirmDelete(template._id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="template-content">
                  <div className="content-section">
                    <h5>الرد التلقائي</h5>
                    <p>{template.commentReply}</p>
                  </div>
                  <div className="content-section">
                    <h5>الرسالة الخاصة</h5>
                    <p>{template.privateMessage}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 🔹 مربع حوار تأكيد الحذف */}
      {showConfirmation && (
        <div className="confirmation-overlay">
          <div className="confirmation-dialog">
            <h4>تأكيد الحذف</h4>
            <p>هل أنت متأكد من رغبتك في حذف هذا القالب؟ لا يمكن التراجع عن هذا الإجراء.</p>
            <div className="dialog-actions">
              <button className="cancel-action" onClick={() => setShowConfirmation(false)}>
                إلغاء
              </button>
              <button className="confirm-action" onClick={handleDelete}>
                نعم، احذف القالب
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Templates;
