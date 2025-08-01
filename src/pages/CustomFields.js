import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import authService from '../services/auth';
import { Plus, Trash2, Edit, AlertCircle, Check, Search, X, Settings, Database } from 'lucide-react';
import './CustomFields.css';

function CustomFields() {
  const navigate = useNavigate();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: '', type: '' });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [newField, setNewField] = useState({
    name: '',
    type: 'text',
    description: '',
    isRequired: false,
    options: [],
    variable: ''
  });

  // إظهار إشعار
  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: '' });
    }, 3000);
  };

  // جلب الحقول المخصصة
  const fetchFields = async () => {
    try {
      setLoading(true);
      const response = await api.get('custom-fields');
      setFields(response.data.data);
    } catch (error) {
      if (error.response?.status === 401) {
        showNotification('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى', 'error');
        setTimeout(() => authService.logout(), 2000);
      } else {
        setError('حدث خطأ أثناء جلب الحقول المخصصة');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      const token = authService.getToken();
      if (!token || authService.isTokenExpired(token)) {
        showNotification('الرجاء تسجيل الدخول للوصول إلى هذه الصفحة', 'error');
        navigate('/login');
        return;
      }
      fetchFields();
    };
    
    checkAuth();
  }, [navigate]);

  // إضافة حقل جديد
  const handleAddField = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('custom-fields', newField);
      setFields([...fields, response.data.data]);
      setShowAddModal(false);
      showNotification('تم إضافة الحقل بنجاح', 'success');
      setNewField({
        name: '',
        type: 'text',
        description: '',
        isRequired: false,
        options: [],
        variable: ''
      });
    } catch (error) {
      showNotification(error.response?.data?.message || 'حدث خطأ أثناء إضافة الحقل', 'error');
    }
  };

  // حذف حقل
  const handleDeleteField = async (fieldId) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الحقل؟')) {
      try {
        await api.delete(`custom-fields/${fieldId}`);
        setFields(fields.filter(field => field._id !== fieldId));
        showNotification('تم حذف الحقل بنجاح', 'success');
      } catch (error) {
        showNotification(error.response?.data?.message || 'حدث خطأ أثناء حذف الحقل', 'error');
      }
    }
  };

  // فتح نافذة التعديل
  const handleEditClick = (field) => {
    setEditingField({
      ...field,
      options: field.options || []
    });
    setShowEditModal(true);
  };

  // تحديث حقل
  const handleUpdateField = async (e) => {
    e.preventDefault();
    try {
      const response = await api.put(`custom-fields/${editingField._id}`, editingField);
      setFields(fields.map(field => 
        field._id === editingField._id ? response.data.data : field
      ));
      setShowEditModal(false);
      showNotification('تم تحديث الحقل بنجاح', 'success');
    } catch (error) {
      showNotification(error.response?.data?.message || 'حدث خطأ أثناء تحديث الحقل', 'error');
    }
  };

  // تحديث الحقل المتغير تلقائياً عند تغيير الاسم
  const handleNameChange = (e, isEditing = false) => {
    const name = e.target.value;
    const variable = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '')
      .replace(/_{2,}/g, '_');

    if (isEditing) {
      setEditingField(prev => ({
        ...prev,
        name,
        variable
      }));
    } else {
      setNewField(prev => ({
        ...prev,
        name,
        variable
      }));
    }
  };

  return (
    <div className="custom-fields-container">
      {/* نظام الإشعارات */}
      {notification.show && (
        <div className={`notification ${notification.type}`}>
          {notification.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          <span>{notification.message}</span>
          <button onClick={() => setNotification({ show: false, message: '', type: '' })} className="close-btn">
            <X size={18} />
          </button>
        </div>
      )}

      <div className="page-header">
        <div className="header-content">
          <h2>
            <Database size={24} />
            إدارة الحقول المخصصة
          </h2>
          <p>إنشاء وإدارة الحقول المخصصة للعملاء</p>
        </div>
        <button className="add-field-btn" onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          إضافة حقل جديد
        </button>
      </div>

      {/* عرض الحقول المخصصة */}
      <div className="fields-grid">
        {loading ? (
          <div className="loading-state">جاري التحميل...</div>
        ) : error ? (
          <div className="error-state">
            <AlertCircle size={24} />
            <p>{error}</p>
          </div>
        ) : fields.length === 0 ? (
          <div className="empty-state">
            <Database size={48} />
            <h3>لا توجد حقول مخصصة</h3>
            <p>قم بإضافة حقل جديد للبدء في تخصيص بيانات العملاء</p>
            <button className="add-first-field-btn" onClick={() => setShowAddModal(true)}>
              <Plus size={18} />
              إضافة حقل جديد
            </button>
          </div>
        ) : (
          fields.map(field => (
            <div key={field._id} className="field-card">
              <div className="field-header">
                <h3>{field.name}</h3>
                <div className="field-actions">
                  <button 
                    className="edit-btn" 
                    title="تعديل"
                    onClick={() => handleEditClick(field)}
                  >
                    <Edit size={16} />
                  </button>
                  <button 
                    className="delete-btn" 
                    title="حذف"
                    onClick={() => handleDeleteField(field._id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="field-content">
                <p className="field-description">{field.description}</p>
                <div className="field-meta">
                  <span className="field-type">{field.type}</span>
                  {field.isRequired && <span className="required-badge">مطلوب</span>}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* نافذة إضافة حقل جديد */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <Plus size={20} style={{ marginLeft: '8px' }} />
                إضافة حقل مخصص جديد
              </h3>
              <button 
                className="close-modal" 
                onClick={() => setShowAddModal(false)}
                title="إغلاق"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddField}>
              <div className="form-group">
                <label htmlFor="fieldName">اسم الحقل</label>
                <input
                  type="text"
                  id="fieldName"
                  value={newField.name}
                  onChange={(e) => handleNameChange(e)}
                  placeholder="مثال: رقم الهاتف، العنوان، تاريخ الميلاد"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="fieldVariable">متغير الحقل في الرسائل</label>
                <div className="variable-field">
                  <span className="variable-prefix">{"{"}{"{"}{"}"}</span>
                  <input
                    type="text"
                    id="fieldVariable"
                    value={newField.variable}
                    onChange={(e) => setNewField({ ...newField, variable: e.target.value })}
                    placeholder="سيستخدم هذا المتغير في الرسائل"
                    required
                  />
                  <span className="variable-suffix">{"{"}{"}"}{"}"}</span>
                </div>
                <small className="form-hint">استخدم هذا المتغير في الرسائل لإدراج قيمة الحقل</small>
              </div>
              
              <div className="form-group">
                <label htmlFor="fieldType">نوع الحقل</label>
                <select
                  id="fieldType"
                  value={newField.type}
                  onChange={(e) => setNewField({ ...newField, type: e.target.value })}
                >
                  <option value="text">نص (Text)</option>
                  <option value="number">رقم (Number)</option>
                  <option value="email">بريد إلكتروني (Email)</option>
                  <option value="phone">رقم هاتف (Phone)</option>
                  <option value="date">تاريخ (Date)</option>
                  <option value="select">قائمة منسدلة (Select)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="fieldDescription">وصف الحقل</label>
                <textarea
                  id="fieldDescription"
                  value={newField.description}
                  onChange={(e) => setNewField({ ...newField, description: e.target.value })}
                  placeholder="اكتب وصفاً توضيحياً للحقل يساعد في فهم الغرض منه..."
                />
              </div>

              <div className="form-group">
                <label className="checkbox-group">
                  <input
                    type="checkbox"
                    checked={newField.isRequired}
                    onChange={(e) => setNewField({ ...newField, isRequired: e.target.checked })}
                  />
                  <span>هذا الحقل إلزامي</span>
                </label>
              </div>

              {newField.type === 'select' && (
                <div className="form-group">
                  <label>خيارات القائمة المنسدلة</label>
                  <textarea
                    value={newField.options.join('\n')}
                    onChange={(e) => setNewField({ 
                      ...newField, 
                      options: e.target.value.split('\n').filter(opt => opt.trim()) 
                    })}
                    placeholder="اكتب كل خيار في سطر منفصل..."
                    rows={4}
                  />
                  <small className="form-hint">اكتب كل خيار في سطر جديد</small>
                </div>
              )}

              <div className="form-actions">
                <button 
                  type="button" 
                  className="cancel-btn" 
                  onClick={() => setShowAddModal(false)}
                >
                  إلغاء
                </button>
                <button type="submit" className="submit-btn">
                  <Plus size={18} />
                  إضافة الحقل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* نافذة تعديل الحقل */}
      {showEditModal && editingField && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <Edit size={20} style={{ marginLeft: '8px' }} />
                تعديل الحقل المخصص
              </h3>
              <button 
                className="close-modal" 
                onClick={() => setShowEditModal(false)}
                title="إغلاق"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateField}>
              <div className="form-group">
                <label htmlFor="editFieldName">اسم الحقل</label>
                <input
                  type="text"
                  id="editFieldName"
                  value={editingField.name}
                  onChange={(e) => handleNameChange(e, true)}
                  placeholder="مثال: رقم الهاتف، العنوان، تاريخ الميلاد"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="editFieldVariable">متغير الحقل في الرسائل</label>
                <div className="variable-field">
                  <span className="variable-prefix">{"{"}{"{"}{"}"}</span>
                  <input
                    type="text"
                    id="editFieldVariable"
                    value={editingField.variable}
                    onChange={(e) => setEditingField({ ...editingField, variable: e.target.value })}
                    placeholder="سيستخدم هذا المتغير في الرسائل"
                    required
                  />
                  <span className="variable-suffix">{"{"}{"}"}{"}"}</span>
                </div>
                <small className="form-hint">استخدم هذا المتغير في الرسائل لإدراج قيمة الحقل</small>
              </div>

              <div className="form-group">
                <label htmlFor="editFieldType">نوع الحقل</label>
                <select
                  id="editFieldType"
                  value={editingField.type}
                  onChange={(e) => setEditingField({ ...editingField, type: e.target.value })}
                >
                  <option value="text">نص (Text)</option>
                  <option value="number">رقم (Number)</option>
                  <option value="email">بريد إلكتروني (Email)</option>
                  <option value="phone">رقم هاتف (Phone)</option>
                  <option value="date">تاريخ (Date)</option>
                  <option value="select">قائمة منسدلة (Select)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="editFieldDescription">وصف الحقل</label>
                <textarea
                  id="editFieldDescription"
                  value={editingField.description}
                  onChange={(e) => setEditingField({ ...editingField, description: e.target.value })}
                  placeholder="اكتب وصفاً توضيحياً للحقل يساعد في فهم الغرض منه..."
                />
              </div>

              <div className="form-group">
                <label className="checkbox-group">
                  <input
                    type="checkbox"
                    checked={editingField.isRequired}
                    onChange={(e) => setEditingField({ ...editingField, isRequired: e.target.checked })}
                  />
                  <span>هذا الحقل إلزامي</span>
                </label>
              </div>

              {editingField.type === 'select' && (
                <div className="form-group">
                  <label>خيارات القائمة المنسدلة</label>
                  <textarea
                    value={editingField.options.join('\n')}
                    onChange={(e) => setEditingField({ 
                      ...editingField, 
                      options: e.target.value.split('\n').filter(opt => opt.trim()) 
                    })}
                    placeholder="اكتب كل خيار في سطر منفصل..."
                    rows={4}
                  />
                  <small className="form-hint">اكتب كل خيار في سطر جديد</small>
                </div>
              )}

              <div className="form-actions">
                <button 
                  type="button" 
                  className="cancel-btn" 
                  onClick={() => setShowEditModal(false)}
                >
                  إلغاء
                </button>
                <button type="submit" className="submit-btn">
                  <Check size={18} />
                  حفظ التغييرات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomFields; 