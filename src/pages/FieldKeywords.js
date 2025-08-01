import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import apiService from "../services/apiService";
import authService from "../services/auth";
import { Plus, Trash2, Edit, AlertCircle, Check, Search, ToggleLeft, ToggleRight, X, ArrowUp, ArrowDown } from "lucide-react";
import "./FieldKeywords.css";

function FieldKeywords() {
  const navigate = useNavigate();
  const [fieldKeywords, setFieldKeywords] = useState([]);
  const [formData, setFormData] = useState({
    keyword: "",
    name: "",
    description: "",
    welcomeMessage: "",
    successMessage: "",
    questions: []
  });
  const [editingId, setEditingId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: "", type: "" });
  const [loading, setLoading] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [customFields, setCustomFields] = useState([]);

  // إظهار إشعار
  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "" });
    }, 3000);
  };

  // جلب الكلمات المفتاحية للحقول
  const fetchFieldKeywords = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiService.getAllFieldKeywords({ search: searchTerm });
      setFieldKeywords(response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        showNotification("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى", "error");
        setTimeout(() => authService.logout(), 2000);
      } else {
        showNotification("حدث خطأ أثناء جلب الكلمات المفتاحية للحقول", "error");
        console.error("خطأ جلب الكلمات المفتاحية للحقول:", error);
      }
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  // جلب الحقول المخصصة
  const fetchCustomFields = useCallback(async () => {
    try {
      const response = await apiService.getAllCustomFields();
      setCustomFields(response.data);
    } catch (error) {
      console.error("خطأ في جلب الحقول المخصصة:", error);
      showNotification("حدث خطأ أثناء جلب الحقول المخصصة", "error");
    }
  }, []);

  // تحميل البيانات الأولية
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
        await Promise.all([
          fetchFieldKeywords(),
          fetchCustomFields()
        ]);
      } catch (error) {
        showNotification("حدث خطأ في التحقق من صلاحية الجلسة", "error");
        console.error("خطأ المصادقة:", error);
      } finally {
        setLoadingAuth(false);
      }
    };
    
    checkAuth();
  }, [navigate, fetchFieldKeywords, fetchCustomFields]);

  // إعادة تعيين النموذج
  const resetForm = () => {
    setFormData({
      keyword: "",
      name: "",
      description: "",
      welcomeMessage: "",
      successMessage: "",
      questions: []
    });
    setEditingId(null);
    setIsEditing(false);
  };

  // إضافة سؤال جديد
  const addQuestion = () => {
    setFormData(prev => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          order: prev.questions.length + 1,
          text: "",
          customField: "",
          errorMessage: "الرجاء إدخال قيمة صحيحة"
        }
      ]
    }));
  };

  // حذف سؤال
  const removeQuestion = (index) => {
    setFormData(prev => {
      const newQuestions = prev.questions.filter((_, i) => i !== index)
        .map((q, i) => ({ ...q, order: i + 1 }));
      return { ...prev, questions: newQuestions };
    });
  };

  // تحريك السؤال لأعلى
  const moveQuestionUp = (index) => {
    if (index === 0) return;
    setFormData(prev => {
      const newQuestions = [...prev.questions];
      [newQuestions[index], newQuestions[index - 1]] = [newQuestions[index - 1], newQuestions[index]];
      return { ...prev, questions: newQuestions.map((q, i) => ({ ...q, order: i + 1 })) };
    });
  };

  // تحريك السؤال لأسفل
  const moveQuestionDown = (index) => {
    if (index === formData.questions.length - 1) return;
    setFormData(prev => {
      const newQuestions = [...prev.questions];
      [newQuestions[index], newQuestions[index + 1]] = [newQuestions[index + 1], newQuestions[index]];
      return { ...prev, questions: newQuestions.map((q, i) => ({ ...q, order: i + 1 })) };
    });
  };

  // تحديث بيانات السؤال
  const updateQuestion = (index, field, value) => {
    setFormData(prev => {
      const newQuestions = [...prev.questions];
      newQuestions[index] = { ...newQuestions[index], [field]: value };
      return { ...prev, questions: newQuestions };
    });
  };

  // معالجة تغيير الحقول
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // معالجة الإرسال
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      showNotification("يجب تسجيل الدخول أولا", "error");
      return;
    }

    try {
      if (isEditing) {
        await apiService.updateFieldKeyword(editingId, formData);
        showNotification("تم تحديث الكلمة المفتاحية بنجاح", "success");
      } else {
        await apiService.createFieldKeyword(formData);
        showNotification("تم إضافة الكلمة المفتاحية بنجاح", "success");
      }
      
      resetForm();
      fetchFieldKeywords();
    } catch (error) {
      console.error("خطأ: ", error);
      showNotification(error.message || "حدث خطأ أثناء حفظ الكلمة المفتاحية", "error");
    }
  };

  // معالجة التعديل
  const handleEdit = async (id) => {
    try {
      const response = await apiService.getFieldKeywordById(id);
      setFormData(response.data);
      setEditingId(id);
      setIsEditing(true);
    } catch (error) {
      showNotification("حدث خطأ أثناء جلب بيانات الكلمة المفتاحية", "error");
    }
  };

  // تأكيد الحذف
  const confirmDelete = (id) => {
    setDeleteId(id);
    setShowConfirmation(true);
  };

  // معالجة الحذف
  const handleDelete = async () => {
    try {
      await apiService.deleteFieldKeyword(deleteId);
      setShowConfirmation(false);
      showNotification("تم حذف الكلمة المفتاحية بنجاح", "success");
      fetchFieldKeywords();
    } catch (error) {
      showNotification(error.message || "حدث خطأ أثناء حذف الكلمة المفتاحية", "error");
    }
  };

  // تغيير حالة الكلمة المفتاحية
  const handleToggleStatus = async (id) => {
    try {
      await apiService.toggleFieldKeywordStatus(id);
      fetchFieldKeywords();
    } catch (error) {
      showNotification("حدث خطأ أثناء تغيير حالة الكلمة المفتاحية", "error");
    }
  };

  if (loadingAuth) {
    return (
      <div className="loading">
        <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
    );
  }

  return (
    <div className="field-keywords-container">
      {/* رأس الصفحة */}
      <div className="page-header">
        <h2>الكلمات المفتاحية للحقول المخصصة</h2>
        <p>إدارة الكلمات المفتاحية وربطها بالحقول المخصصة</p>
      </div>

      {/* نظام الإشعارات */}
      {notification.show && (
        <div className={`notification ${notification.type}`}>
          {notification.type === 'success' ? <Check size={20} /> : <AlertCircle size={20} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* نموذج إضافة/تعديل الكلمة المفتاحية */}
      <div className="field-keyword-form-container">
        <div className="form-header">
          <h3>{isEditing ? "تعديل الكلمة المفتاحية" : "إضافة كلمة مفتاحية جديدة"}</h3>
          {isEditing && (
            <button className="cancel-btn" onClick={resetForm}>
              <X size={18} />
              <span>إلغاء التعديل</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="field-keyword-form">
          <div className="form-group">
            <label htmlFor="keyword">الكلمة المفتاحية</label>
            <input
              type="text"
              id="keyword"
              name="keyword"
              value={formData.keyword}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="name">اسم النموذج</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">الوصف</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="welcomeMessage">رسالة الترحيب</label>
            <textarea
              id="welcomeMessage"
              name="welcomeMessage"
              value={formData.welcomeMessage}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="successMessage">رسالة النجاح</label>
            <textarea
              id="successMessage"
              name="successMessage"
              value={formData.successMessage}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* قسم الأسئلة */}
          <div className="questions-section">
            <h4>الأسئلة</h4>
            <div className="questions-list">
              {formData.questions.map((question, index) => (
                <div key={index} className="question-item">
                  <div className="question-header">
                    <span className="question-number">السؤال {index + 1}</span>
                    <div className="question-actions">
                      <button
                        type="button"
                        onClick={() => moveQuestionUp(index)}
                        disabled={index === 0}
                      >
                        <ArrowUp size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestionDown(index)}
                        disabled={index === formData.questions.length - 1}
                      >
                        <ArrowDown size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeQuestion(index)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="question-content">
                    <div className="form-group">
                      <label>نص السؤال</label>
                      <input
                        type="text"
                        value={question.text}
                        onChange={(e) => updateQuestion(index, 'text', e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>الحقل المخصص</label>
                      <select
                        value={question.customField}
                        onChange={(e) => updateQuestion(index, 'customField', e.target.value)}
                        required
                      >
                        <option value="">اختر الحقل المخصص</option>
                        {customFields.map(field => (
                          <option key={field._id} value={field._id}>
                            {field.name} ({field.variable})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>رسالة الخطأ</label>
                      <input
                        type="text"
                        value={question.errorMessage}
                        onChange={(e) => updateQuestion(index, 'errorMessage', e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="add-question-btn"
              onClick={addQuestion}
            >
              <Plus size={18} />
              <span>إضافة سؤال جديد</span>
            </button>
          </div>

          <button type="submit" className="submit-btn">
            {isEditing ? "تحديث" : "إضافة"}
          </button>
        </form>
      </div>

      {/* البحث */}
      <div className="search-container">
        <div className="search-input">
          <input
            type="text"
            placeholder="البحث في الكلمات المفتاحية..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Search className="search-icon" size={20} />
        </div>
      </div>

      {/* قائمة الكلمات المفتاحية */}
      {loading ? (
        <div className="loading">
          <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : fieldKeywords.length > 0 ? (
        <div className="field-keywords-grid">
          {fieldKeywords.map(fieldKeyword => (
            <div
              key={fieldKeyword._id}
              className={`field-keyword-card ${!fieldKeyword.isActive ? 'inactive' : ''}`}
            >
              <div className="field-keyword-card-header">
                <div className="flex justify-between items-center">
                  <h4>{fieldKeyword.name}</h4>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleToggleStatus(fieldKeyword._id)}
                      className="toggle-btn"
                    >
                      {fieldKeyword.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                    </button>
                    <button
                      onClick={() => handleEdit(fieldKeyword._id)}
                      className="edit-btn"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => confirmDelete(fieldKeyword._id)}
                      className="delete-btn"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="field-keyword-card-content">
                <p><strong>الكلمة المفتاحية:</strong> {fieldKeyword.keyword}</p>
                {fieldKeyword.description && (
                  <p><strong>الوصف:</strong> {fieldKeyword.description}</p>
                )}
                <div className="field-keyword-questions">
                  <h5>الأسئلة:</h5>
                  {fieldKeyword.questions.map((question, index) => (
                    <div key={index} className="field-keyword-question">
                      <p><strong>{index + 1}. {question.text}</strong></p>
                      <p className="text-sm text-gray-500">
                        الحقل المخصص: {question.customField.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <AlertCircle size={48} />
          <p>لا توجد كلمات مفتاحية للحقول</p>
          <p>قم بإضافة كلمة مفتاحية جديدة باستخدام النموذج أعلاه</p>
        </div>
      )}

      {/* مربع حوار تأكيد الحذف */}
      {showConfirmation && (
        <div className="confirmation-overlay">
          <div className="confirmation-dialog">
            <h4>تأكيد الحذف</h4>
            <p>هل أنت متأكد من حذف هذه الكلمة المفتاحية؟</p>
            <div className="dialog-actions">
              <button
                className="cancel-action"
                onClick={() => setShowConfirmation(false)}
              >
                إلغاء
              </button>
              <button
                className="confirm-action"
                onClick={handleDelete}
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FieldKeywords; 