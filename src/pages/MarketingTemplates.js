import React, { useState, useEffect } from "react";
import api from "../services/api";
import { AlertCircle, Plus, Edit, Trash2, Save, X, BellRing, Eye, Loader, Check, FileImage, Info } from "lucide-react";
import ImageUploader from "../components/ImageUploader";
import "./MarketingTemplates.css";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3000";

const MarketingTemplates = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Form state for creating/editing template
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create"); // "create" or "edit"
  const [currentTemplate, setCurrentTemplate] = useState({
    id: null,
    title: "",
    description: "",
    is_default: false,
    images: []
  });
  
  // Preview mode
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  
  // Form validation
  const [formErrors, setFormErrors] = useState({});
  
  // Fetch templates on component mount
  useEffect(() => {
    fetchTemplates();
  }, []);
  
  // Fetch all marketing opt-in templates
  const fetchTemplates = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.get(`facebook/marketing-templates`);
      
      if (response.data.success) {
        setTemplates(response.data.templates || []);
      } else {
        setError(response.data.message || "حدث خطأ أثناء استرجاع القوالب");
      }
    } catch (error) {
      console.error("❌ خطأ في استرجاع قوالب التسويق:", error);
      setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };
  
  // Validate form fields
  const validateForm = () => {
    const errors = {};
    
    if (!currentTemplate.title.trim()) {
      errors.title = "عنوان القالب مطلوب";
    } else if (currentTemplate.title.length > 100) {
      errors.title = "عنوان القالب يجب ألا يتجاوز 100 حرف";
    }
    
    if (currentTemplate.description && currentTemplate.description.length > 500) {
      errors.description = "وصف القالب يجب ألا يتجاوز 500 حرف";
    }
    
    if (currentTemplate.images.length === 0) {
      errors.images = "يجب إضافة صورة واحدة على الأقل";
    } else if (currentTemplate.images.length > 1) {
      errors.images = "يمكن إضافة صورة واحدة فقط لطلب الموافقة التسويقية";
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  // Handle form submit (create or edit template)
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      
      const payload = {
        title: currentTemplate.title,
        description: currentTemplate.description || "",
        is_default: currentTemplate.is_default,
        image_url: currentTemplate.images.length > 0 ? currentTemplate.images[0].url : null
      };
      
      let response;
      
      if (formMode === "create") {
        response = await api.post(`facebook/marketing-templates`, payload);
      } else {
        response = await api.put(`facebook/marketing-templates/${currentTemplate.id}`, payload);
      }
      
      if (response.data.success) {
        setSuccess(formMode === "create" ? "تم إنشاء القالب بنجاح" : "تم تحديث القالب بنجاح");
        fetchTemplates();
        resetForm();
      } else {
        setError(response.data.message || "حدث خطأ أثناء حفظ القالب");
      }
    } catch (error) {
      console.error("❌ خطأ في حفظ قالب التسويق:", error);
      setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };
  
  // Handle editing a template
  const handleEditTemplate = (template) => {
    setFormMode("edit");
    setCurrentTemplate({
      id: template.id,
      title: template.title,
      description: template.description || "",
      is_default: template.is_default,
      images: template.image_url ? [{ url: template.image_url }] : []
    });
    setIsFormOpen(true);
    setFormErrors({});
  };
  
  // Handle deleting a template
  const handleDeleteTemplate = async (id) => {
    if (!window.confirm("هل أنت متأكد من رغبتك في حذف هذا القالب؟")) {
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.delete(`facebook/marketing-templates/${id}`);
      
      if (response.data.success) {
        setSuccess("تم حذف القالب بنجاح");
        fetchTemplates();
      } else {
        setError(response.data.message || "حدث خطأ أثناء حذف القالب");
      }
    } catch (error) {
      console.error("❌ خطأ في حذف قالب التسويق:", error);
      setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };
  
  // Handle setting a template as default
  const handleSetDefault = async (id) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.post(`facebook/marketing-templates/${id}/set-default`);
      
      if (response.data.success) {
        setSuccess("تم تعيين القالب كافتراضي بنجاح");
        fetchTemplates();
      } else {
        setError(response.data.message || "حدث خطأ أثناء تعيين القالب كافتراضي");
      }
    } catch (error) {
      console.error("❌ خطأ في تعيين قالب التسويق كافتراضي:", error);
      setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };
  
  // Open preview modal
  const handlePreviewTemplate = (template) => {
    setPreviewTemplate(template);
    setIsPreviewOpen(true);
  };
  
  // Reset form state
  const resetForm = () => {
    setCurrentTemplate({
      id: null,
      title: "",
      description: "",
      is_default: false,
      images: []
    });
    setIsFormOpen(false);
    setFormMode("create");
    setFormErrors({});
  };
  
  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setCurrentTemplate({
      ...currentTemplate,
      [name]: type === "checkbox" ? checked : value
    });
  };
  
  // Handle image uploads
  const handleImagesUploaded = (images) => {
    setCurrentTemplate({
      ...currentTemplate,
      images
    });
  };
  
  return (
    <div className="marketing-templates-page">
      <h1 className="page-title">
        <BellRing size={28} />
        إدارة قوالب طلبات الموافقة التسويقية
      </h1>
      
      <div className="templates-description">
        <Info size={20} />
        <p>
          قم بإنشاء وإدارة قوالب طلبات الموافقة على الرسائل التسويقية. يتكون كل قالب من عنوان وصورة اختيارية.
          سيتم استخدام هذه القوالب عند إرسال طلبات الموافقة على الرسائل التسويقية للزبائن.
        </p>
      </div>
      
      {/* Success message */}
      {success && (
        <div className="success-message">
          <Check size={22} />
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} className="dismiss-button" aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>
      )}
      
      {/* Error message */}
      {error && (
        <div className="error-message">
          <AlertCircle size={22} />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="dismiss-button" aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>
      )}
      
      {/* New template button */}
      <div className="template-actions">
        <button 
          className="new-template-button"
          onClick={() => {
            setFormMode("create");
            setIsFormOpen(true);
            setFormErrors({});
          }}
        >
          <Plus size={18} />
          <span>إنشاء قالب جديد</span>
        </button>
      </div>
      
      {/* Loading indicator */}
      {loading && (
        <div className="loading-indicator">
          <Loader className="spin-animation" size={40} />
          <span>جاري التحميل...</span>
        </div>
      )}
      
      {/* Templates list */}
      {!loading && templates.length === 0 ? (
        <div className="empty-templates">
          <FileImage size={48} />
          <p>لا توجد قوالب حالياً</p>
          <p className="empty-description">قم بإنشاء قالب جديد للبدء</p>
        </div>
      ) : (
        <div className="templates-grid">
          {templates.map((template) => (
            <div key={template.id || template._id} className={`template-card ${template.is_default ? 'default-template' : ''}`}>
              {template.is_default && (
                <div className="default-badge">
                  <Check size={14} />
                  <span>افتراضي</span>
                </div>
              )}
              
              <div className="template-image">
                {template.image_url ? (
                  <img src={template.image_url} alt={template.title} />
                ) : (
                  <div className="no-image">
                    <FileImage size={48} />
                    <span>لا توجد صورة</span>
                  </div>
                )}
              </div>
              
              <div className="template-content">
                <h3 className="template-title">{template.title}</h3>
                {template.description && (
                  <p className="template-description">{template.description}</p>
                )}
              </div>
              
              <div className="template-actions">
                <button 
                  className="action-button preview-action" 
                  onClick={() => handlePreviewTemplate(template)}
                  title="معاينة"
                >
                  <Eye size={18} />
                </button>
                
                <button 
                  className="action-button edit-action" 
                  onClick={() => handleEditTemplate(template)}
                  title="تعديل"
                >
                  <Edit size={18} />
                </button>
                
                <button 
                  className="action-button delete-action" 
                  onClick={() => handleDeleteTemplate(template.id || template._id)}
                  title="حذف"
                  disabled={template.is_default}
                >
                  <Trash2 size={18} />
                </button>
                
                {!template.is_default && (
                  <button 
                    className="action-button default-action" 
                    onClick={() => handleSetDefault(template.id || template._id)}
                    title="تعيين كافتراضي"
                  >
                    <Check size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Template form modal */}
      {isFormOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{formMode === "create" ? "إنشاء قالب جديد" : "تعديل القالب"}</h2>
              <button className="close-button" onClick={resetForm}>
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="template-form">
              <div className="form-group">
                <label htmlFor="title">عنوان القالب *</label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={currentTemplate.title}
                  onChange={handleInputChange}
                  placeholder="أدخل عنوان القالب"
                  required
                />
                {formErrors.title && <div className="form-error">{formErrors.title}</div>}
              </div>
              
              <div className="form-group">
                <label htmlFor="description">وصف القالب (اختياري)</label>
                <textarea
                  id="description"
                  name="description"
                  value={currentTemplate.description}
                  onChange={handleInputChange}
                  placeholder="أدخل وصفًا مختصرًا للقالب"
                  rows={3}
                />
                {formErrors.description && <div className="form-error">{formErrors.description}</div>}
              </div>
              
              <div className="form-group">
                <label>صورة القالب *</label>
                <ImageUploader
                  onImagesUploaded={handleImagesUploaded}
                  maxImages={1}
                  initialImages={currentTemplate.images}
                />
                {formErrors.images && <div className="form-error">{formErrors.images}</div>}
                <p className="form-hint">يمكنك إضافة صورة واحدة فقط للقالب. الأبعاد المثالية 1.91:1</p>
              </div>
              
              <div className="form-group checkbox-group">
                <input
                  type="checkbox"
                  id="is_default"
                  name="is_default"
                  checked={currentTemplate.is_default}
                  onChange={handleInputChange}
                />
                <label htmlFor="is_default">تعيين كقالب افتراضي</label>
              </div>
              
              <div className="form-actions">
                <button type="button" className="cancel-button" onClick={resetForm}>
                  <X size={18} />
                  <span>إلغاء</span>
                </button>
                
                <button type="submit" className="save-button" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader size={18} className="spin-animation" />
                      <span>جاري الحفظ...</span>
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      <span>حفظ القالب</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Preview modal */}
      {isPreviewOpen && previewTemplate && (
        <div className="modal-overlay">
          <div className="modal-content preview-modal">
            <div className="modal-header">
              <h2>معاينة القالب</h2>
              <button className="close-button" onClick={() => setIsPreviewOpen(false)}>
                <X size={24} />
              </button>
            </div>
            
            <div className="preview-content">
              <div className="preview-title">
                <BellRing size={20} />
                <h3>{previewTemplate.title}</h3>
              </div>
              
              {previewTemplate.description && (
                <p className="preview-description">{previewTemplate.description}</p>
              )}
              
              <div className="preview-image">
                {previewTemplate.image_url ? (
                  <img src={previewTemplate.image_url} alt={previewTemplate.title} />
                ) : (
                  <div className="no-image">
                    <FileImage size={48} />
                    <span>لا توجد صورة</span>
                  </div>
                )}
              </div>
              
              <div className="preview-buttons">
                <button className="preview-allow-button">
                  <Check size={16} />
                  <span>سماح</span>
                </button>
                <button className="preview-deny-button">
                  <X size={16} />
                  <span>لا، شكرًا</span>
                </button>
              </div>
              
              <p className="preview-disclaimer">
                هذه معاينة فقط. ستظهر الرسالة بشكل مختلف قليلاً عند استلامها في ماسنجر.
              </p>
            </div>
            
            <div className="modal-footer">
              <button className="close-preview-button" onClick={() => setIsPreviewOpen(false)}>
                <X size={18} />
                <span>إغلاق المعاينة</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketingTemplates; 