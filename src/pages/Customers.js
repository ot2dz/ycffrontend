import React, { useState, useEffect, useRef } from "react";
import api from "../services/api";
import { 
  fetchFacebookLabels as fetchLabelsFromAPI,
  createFacebookLabel as createLabelAPI,
  associateLabelWithUser as associateLabelAPI,
  fetchCustomerLabels as fetchCustomerLabelsAPI
} from "../services/apiService";
import { AlertCircle, Users, Loader, ChevronLeft, ChevronRight, Send, Check, X, MessageCircle, AlertTriangle, Info, RefreshCw, BellPlus, BellRing, MailQuestion, Clock, Settings, PlayCircle, PauseCircle, CheckSquare, Filter, Trash2, Upload, PlusCircle, Tag, RefreshCcw, Database } from "lucide-react";
import ImageUploader from '../components/ImageUploader';
import MediaUploader from '../components/MediaUploader';
import './Customers.css';

const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? "http://91.99.71.169:3000"
  : "http://localhost:3000";

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estados para paginación y vista
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [paginatedCustomers, setPaginatedCustomers] = useState([]);
  const [dataFromCache, setDataFromCache] = useState(false);
  
  // Estados para modo de vista y actualización de datos
  const [viewMode, setViewMode] = useState('standard'); // 'standard' or 'marketing'
  const [isUpdatingList, setIsUpdatingList] = useState(false);
  const [updateStats, setUpdateStats] = useState(null);
  const [showUpdateNote, setShowUpdateNote] = useState(true);
  
  // Ref para controlar estado de fetching
  const isFetchingRef = useRef(false);
  
  // Estados para selección de clientes
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [selectAllChecked, setSelectAllChecked] = useState(false);
  
  // Estados para estadísticas de marketing
  const [marketingStats, setMarketingStats] = useState({
    optedIn: 0,
    optedOut: 0,
    pending: 0,
    total: 0
  });

  // Estado para filtrado por etiquetas
  const [labelFilter, setLabelFilter] = useState('');
  const [customersLabels, setCustomersLabels] = useState({});

  // Estados para envío de mensajes estándares (24 horas)
  const [standardBulkMessage, setStandardBulkMessage] = useState('');
  const [sendingStandardMessage, setSendingStandardMessage] = useState(false);
  const [standardMessageError, setStandardMessageError] = useState(null);
  const [standardMessageSent, setStandardMessageSent] = useState(false);
  const [standardMessageStats, setStandardMessageStats] = useState(null);
  const [showStandardMessageExamples, setShowStandardMessageExamples] = useState(false);
  const [standardMessageMedia, setStandardMessageMedia] = useState([]);
  
  // Estados para envío de mensajes de marketing
  const [marketingBulkMessage, setMarketingBulkMessage] = useState('');
  const [sendingMarketingMessage, setSendingMarketingMessage] = useState(false);
  const [marketingMessageError, setMarketingMessageError] = useState(null);
  const [marketingMessageSent, setMarketingMessageSent] = useState(false);
  const [marketingMessageStats, setMarketingMessageStats] = useState(null);
  const [showMarketingMessageExamples, setShowMarketingMessageExamples] = useState(false);
  const [optedInCustomers, setOptedInCustomers] = useState([]);
  const [marketingMessageMedia, setMarketingMessageMedia] = useState([]);
  
  // Facebook labels states
  const [facebookLabels, setFacebookLabels] = useState([]);
  const [fetchingLabels, setFetchingLabels] = useState(false);
  const [showFacebookLabels, setShowFacebookLabels] = useState(false);
  const [labelsError, setLabelsError] = useState(null);
  const [newLabelName, setNewLabelName] = useState('');
  const [isCreatingLabel, setIsCreatingLabel] = useState(false);
  const [labelCreationSuccess, setLabelCreationSuccess] = useState(null);
  const [showAssociateLabel, setShowAssociateLabel] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState('');
  const [selectedCustomerForLabel, setSelectedCustomerForLabel] = useState('');
  const [isAssociatingLabel, setIsAssociatingLabel] = useState(false);
  const [labelAssociationSuccess, setLabelAssociationSuccess] = useState(null);
  
  // Estados para envío de mensajes automáticos
  const [autoReminderEnabled, setAutoReminderEnabled] = useState(false);
  const [autoReminderDelay, setAutoReminderDelay] = useState(300); // الوقت بالثواني: 300 ثانية = 5 دقائق
  const [autoReminderMessage, setAutoReminderMessage] = useState("مرحباً! لاحظنا أنك لم تستجب لطلب الاشتراك في رسائلنا. يرجى الموافقة للحصول على أحدث العروض والتحديثات.");
  const [showAutoReminderSettings, setShowAutoReminderSettings] = useState(false);
  const [savingAutoReminder, setSavingAutoReminder] = useState(false);
  const [autoReminderStatus, setAutoReminderStatus] = useState(null);
  const [autoReminderError, setAutoReminderError] = useState(null);
  const [autoReminderStats, setAutoReminderStats] = useState({
    sent: 0,
    conversions: 0,
    pending: 0
  });
  // إضافة متغيرات الحالة للوسائط المتعددة
  const [autoReminderMediaType, setAutoReminderMediaType] = useState('none');
  const [autoReminderMediaUrl, setAutoReminderMediaUrl] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [selectedMediaFile, setSelectedMediaFile] = useState(null);
  const fileInputRef = useRef(null);

  // أمثلة للرسائل التي يمكن إرسالها للزبائن (يمكن تخصيصها لاحقًا لكل نوع)
  const messageExamples = [
    "مرحباً! شكراً لتفاعلك مع صفحتنا. هل لديك أي استفسار حول منتجاتنا/خدماتنا؟",
    "أهلاً! يسعدنا تواصلك معنا. لدينا عروض خاصة هذا الأسبوع، هل ترغب في معرفة المزيد؟",
    "شكراً لتفاعلك معنا! نود إعلامك بأن لدينا خصم 20% على جميع المنتجات حتى نهاية الأسبوع. استخدم كود: WELCOME20",
    "مرحباً بك في خدمة العملاء. نحن هنا للإجابة على استفساراتك على مدار الساعة. كيف يمكننا مساعدتك اليوم؟",
  ];
  
  // دالة لاختيار مثال رسالة للرسائل العادية
  const selectStandardMessageExample = (exampleText) => {
    setStandardBulkMessage(exampleText);
    setShowStandardMessageExamples(false);
  };
  
  // --- دالة لاختيار مثال رسالة للرسائل التسويقية ---
  const selectMarketingMessageExample = (exampleText) => {
    setMarketingBulkMessage(exampleText);
    setShowMarketingMessageExamples(false);
  };
  // ------------------------------------------------

  // Actualizar el hook useEffect para cargar las etiquetas al inicio
  useEffect(() => {
    fetchCustomersAndLabels();
  }, []);

  // دالة جديدة لتحميل كل من العملاء والتصنيفات عند بدء التطبيق
  const fetchCustomersAndLabels = async () => {
    await fetchCustomers();
    
    // تحميل تصنيفات العملاء (بدون المزامنة مع فيسبوك)
    try {
      console.log("🔄 جاري تحميل تصنيفات العملاء...");
      // نستخدم خيار sync: false لتجنب محاولة المزامنة مع فيسبوك
      const result = await fetchCustomerLabelsAPI({ sync: false });
      
      if (result.success) {
        // ميزة المزامنة غير مدعومة من فيسبوك - عرض إشعار للمستخدم
        if (result.message && result.message.includes("غير مدعومة")) {
          console.info("ℹ️ " + result.message);
          // يمكن إضافة رسالة إشعار هنا إذا كان ذلك مناسباً
        }
        
        // تصفية التصنيفات التي تبدأ بـ 'ad_id'
        const filteredLabels = {};
        
        // لكل عميل، تصفية تصنيفاته
        Object.keys(result.customerLabels || {}).forEach(psid => {
          filteredLabels[psid] = (result.customerLabels[psid] || [])
            .filter(label => !label.labelName || !label.labelName.startsWith('ad_id'));
        });
        
        // تحديث الحالة بالتصنيفات المصفاة
        setCustomersLabels(filteredLabels);
        console.log("✅ تم تحميل تصنيفات العملاء بنجاح في بداية التطبيق");
      } else {
        console.warn("⚠️ فشل في جلب تصنيفات العملاء عند بدء التطبيق:", result.message);
      }
    } catch (error) {
      console.error("❌ خطأ في تحميل تصنيفات العملاء عند بدء التطبيق:", error);
    }
    
    // جلب قائمة التصنيفات من فيسبوك دون فتح النافذة
    await fetchLabelsFromFacebook();
  };
  
  // دالة جديدة لجلب التصنيفات فقط دون فتح النافذة
  const fetchLabelsFromFacebook = async () => {
    // Llamar a fetchFacebookLabels con showLabelsWindow = false
    await fetchFacebookLabels(false);
  };
  
  // تطبيق التجزئة كلما تغيرت قائمة العملاء أو الصفحة الحالية أو عدد العناصر لكل صفحة أو وضع العرض
  useEffect(() => {
    applyPagination();
  }, [customers, optedInCustomers, currentPage, itemsPerPage, viewMode, labelFilter, customersLabels]);

  // تحميل إعدادات الرسائل التلقائية عند تحميل الصفحة
  useEffect(() => {
    fetchAutoReminderSettings();
  }, []);

  // دالة لجلب العملاء من الخادم (مع التعديل لاستخدام البيانات المخزنة)
  const fetchCustomers = async (forceUpdate = false) => {
    if (isFetchingRef.current) {
      console.log("تم تجنب استدعاء مكرر لـ fetchCustomers");
      return;
    }
    
    try {
      isFetchingRef.current = true;
      setLoading(true);
      setError(null);
      
      setSelectedCustomers([]);
      setSelectAllChecked(false);
      
      console.log("جاري سحب بيانات العملاء...");
      
      const response = await api.get(`facebook/active-customers${forceUpdate ? '?forceUpdate=true' : ''}`);
      const marketingResponse = await api.get('facebook/marketing-stats');
      
      if (response.data.success && Array.isArray(response.data.customers)) {
        const allCustomersData = response.data.customers;
        const optedIn = allCustomersData.filter(c => c.marketing_opt_in_status === 'OPTED_IN');
        
        setCustomers(allCustomersData);
        setOptedInCustomers(optedIn);
        setDataFromCache(response.data.fromCache || false);
        
        if (marketingResponse.data?.success) {
          setMarketingStats(marketingResponse.data.stats || {
            optedIn: 0,
            optedOut: 0,
            pending: 0,
            total: 0
          });
        }
        
        console.log(`📊 تم استرجاع ${allCustomersData.length} عميل ${response.data.fromCache ? '(من المخزن المؤقت)' : '(تحديث جديد)'}`);
        console.log(`📊 منهم ${optedIn.length} عميل موافق على الرسائل التسويقية`);
        
        // Actualizar las etiquetas de clientes (ahora es asíncrono)
        await updateCustomerLabels();
        
        // Aplicar paginación después de obtener las etiquetas
        applyPagination(allCustomersData);
      } else {
        console.error("❌ البيانات المستلمة غير صالحة:", response.data);
        setError("حدث خطأ أثناء استرجاع قائمة العملاء: البيانات غير صالحة");
        setCustomers([]);
        setOptedInCustomers([]);
      }
    } catch (error) {
      console.error("❌ خطأ في استرجاع قائمة العملاء:", error);
      setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
      setCustomers([]);
      setOptedInCustomers([]);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  };
  
  // دالة لتحديث قائمة العملاء من فيسبوك
  const updateCustomersList = async () => {
    try {
      setIsUpdatingList(true);
      setUpdateStats(null);
      setError(null);
      
      console.log("🔄 جاري تحديث قائمة العملاء من فيسبوك...");
      
      const response = await api.post(`facebook/update-customers`);
      
      if (response.data.success) {
        setUpdateStats(response.data.stats);
        
        // بعد التحديث، نقوم بجلب القائمة المحدثة
        await fetchCustomers();
        
        console.log(`✅ تم تحديث قائمة العملاء بنجاح!`);
      } else {
        setError(response.data.message || "حدث خطأ أثناء تحديث قائمة العملاء");
      }
    } catch (error) {
      console.error("❌ خطأ في تحديث قائمة العملاء:", error);
      setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setIsUpdatingList(false);
    }
  };

  // دالة لإعادة تعيين حالة PSID للعملاء
  const resetInvalidPsids = async () => {
    try {
      if (!window.confirm("هل أنت متأكد من رغبتك في إعادة تعيين حالة PSID لجميع العملاء الذين تم تصنيفهم كغير صالحين؟")) {
        return;
      }
      
      setIsUpdatingList(true);
      setError(null);
      
      console.log("🔄 جاري إعادة تعيين حالة PSID للعملاء...");
      
      const response = await api.post(`facebook/reset-psid-status`);
      
      if (response.data.success) {
        // بعد الإعادة، نقوم بجلب القائمة المحدثة
        await fetchCustomers();
        
        alert(`تم إعادة تعيين حالة صلاحية PSID لـ ${response.data.modifiedCount} عميل بنجاح.`);
        console.log(`✅ تم إعادة تعيين حالة PSID للعملاء بنجاح!`);
      } else {
        setError(response.data.message || "حدث خطأ أثناء إعادة تعيين حالة PSID للعملاء");
      }
    } catch (error) {
      console.error("❌ خطأ في إعادة تعيين حالة PSID للعملاء:", error);
      setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setIsUpdatingList(false);
    }
  };

  // دالة للتحكم في تحديد/إلغاء تحديد عميل
  const toggleCustomerSelection = (customerId) => {
    // التحقق من صحة معرف العميل
    if (!customerId || typeof customerId !== 'string' || customerId.trim() === '') {
      console.error("❌ محاولة تحديد عميل بمعرف غير صالح:", customerId);
      alert("لا يمكن تحديد عميل بمعرف غير صالح");
      return;
    }
    
    // التحقق مما إذا كان العميل غير صالح
    const customer = paginatedCustomers.find(c => c.psid === customerId);
    if (customer && customer.is_valid_psid === false) {
      console.warn(`⚠️ محاولة تحديد عميل بـ PSID غير صالح: ${customerId}`);
      alert(`لا يمكن تحديد العميل "${customer.name || 'غير معروف'}" لأن معرفه (PSID) غير صالح`);
      return;
    }
    
    setSelectedCustomers(prev => {
      // إذا كان العميل محدداً بالفعل، قم بإلغاء تحديده
      if (prev.includes(customerId)) {
        // عند إلغاء تحديد عميل، تأكد من إلغاء تحديد "تحديد الكل"
        if (selectAllChecked) {
          setSelectAllChecked(false);
        }
        return prev.filter(id => id !== customerId);
      } 
      // إذا لم يكن محدداً، قم بإضافته للقائمة
      else {
        // تحقق مما إذا كانت جميع العناصر محددة الآن
        const currentCustomers = viewMode === 'standard' ? customers : optedInCustomers;
        const willAllBeSelected = prev.length + 1 === currentCustomers.length;
        if (willAllBeSelected) {
          setSelectAllChecked(true);
        }
        
        return [...prev, customerId];
      }
    });
  };
  
  // دالة لتحديد/إلغاء تحديد جميع العملاء
  const toggleSelectAll = () => {
    setSelectAllChecked(!selectAllChecked);
    
    if (!selectAllChecked) {
      // تحديد جميع العملاء الصالحين من القائمة الكاملة
      const allValidCustomers = (viewMode === 'standard' ? customers : optedInCustomers)
        .filter(customer => customer.is_valid_psid !== false)
        .map(customer => customer.psid)
        .filter(id => id && typeof id === 'string');
      
      console.log(`📊 تم تحديد ${allValidCustomers.length} عميل من إجمالي العملاء`);
      
      setSelectedCustomers(allValidCustomers);
    } else {
      // إلغاء تحديد الجميع
      setSelectedCustomers([]);
    }
  };

  // --- دالة لطلب موافقة لعميل ---
  const requestMarketingOptIn = async (customerId) => {
    try {
      // البحث عن العميل في القائمة
      const customer = customers.find(c => c.psid === customerId);
      
      // إظهار تأكيد مخصص حسب حالة العميل
      let confirmMessage = "هل تريد إرسال طلب الموافقة على الرسائل التسويقية لهذا العميل؟";
      
      if (customer && customer.marketing_opt_in_status === 'PENDING') {
        confirmMessage = "هذا العميل لديه بالفعل طلب موافقة معلق. هل تريد إرسال طلب جديد؟";
      }
      
      if (!window.confirm(confirmMessage)) {
        return;
      }
      
      // جلب قوالب طلبات الموافقة التسويقية
      setLoading(true);
      
      // أولاً نقوم بجلب القوالب المتاحة من الخادم
      const templatesResponse = await api.get(`facebook/marketing-templates`);
      
      setLoading(false);
      
      if (!templatesResponse.data.success) {
        alert("فشل في استرجاع قوالب طلبات الموافقة التسويقية");
        return;
      }
      
      const templates = templatesResponse.data.templates || [];
      
      // تحديد القالب الافتراضي إذا وجد
      let defaultTemplate = templates.find(t => t.is_default);
      
      // إذا لم يكن هناك قالب افتراضي، استخدم أول قالب في القائمة إن وجد
      if (!defaultTemplate && templates.length > 0) {
        defaultTemplate = templates[0];
      }
      
      let selectedTemplateId = null;
      let templateTitle = "التحديثات والعروض الترويجية"; // العنوان الافتراضي
      let imageUrl = null;
      
      // إذا وجدنا قوالب، نعرض واجهة لاختيار القالب
      if (templates.length > 0) {
        // إنشاء عنصر div للحوار
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'modal-overlay';
        modalOverlay.style.position = 'fixed';
        modalOverlay.style.top = '0';
        modalOverlay.style.left = '0';
        modalOverlay.style.right = '0';
        modalOverlay.style.bottom = '0';
        modalOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
        modalOverlay.style.display = 'flex';
        modalOverlay.style.justifyContent = 'center';
        modalOverlay.style.alignItems = 'center';
        modalOverlay.style.zIndex = '1000';
        
        // إنشاء محتوى الحوار
        const modalContent = document.createElement('div');
        modalContent.className = 'modal-content';
        modalContent.style.backgroundColor = 'white';
        modalContent.style.borderRadius = '8px';
        modalContent.style.padding = '24px';
        modalContent.style.width = '90%';
        modalContent.style.maxWidth = '500px';
        modalContent.style.maxHeight = '80vh';
        modalContent.style.overflowY = 'auto';
        
        // إنشاء عنوان الحوار
        const modalHeader = document.createElement('div');
        modalHeader.style.marginBottom = '16px';
        modalHeader.innerHTML = '<h2 style="margin: 0; font-size: 1.5rem; color: var(--text-primary);">اختر قالب طلب الموافقة</h2>';
        
        // إنشاء تعليمات
        const modalInstructions = document.createElement('p');
        modalInstructions.style.marginBottom = '20px';
        modalInstructions.style.fontSize = '0.95rem';
        modalInstructions.style.color = 'var(--text-secondary)';
        modalInstructions.textContent = 'اختر قالب طلب الموافقة الذي ترغب في استخدامه لإرسال طلب الموافقة على الرسائل التسويقية لهذا العميل.';
        
        // إنشاء قائمة القوالب
        const templatesList = document.createElement('div');
        templatesList.style.display = 'grid';
        templatesList.style.gap = '12px';
        
        templates.forEach(template => {
          const templateCard = document.createElement('div');
          templateCard.className = `template-option ${template.is_default ? 'default-template' : ''}`;
          templateCard.style.border = '1px solid var(--border-color)';
          templateCard.style.borderRadius = '6px';
          templateCard.style.padding = '12px';
          templateCard.style.cursor = 'pointer';
          templateCard.style.display = 'flex';
          templateCard.style.alignItems = 'center';
          templateCard.style.gap = '12px';
          
          if (template.is_default) {
            templateCard.style.borderColor = 'var(--primary)';
            templateCard.style.backgroundColor = 'rgba(var(--primary-rgb), 0.05)';
          }
          
          // إضافة صورة مصغرة إذا وجدت
          if (template.image_url) {
            const thumbnailContainer = document.createElement('div');
            thumbnailContainer.style.width = '60px';
            thumbnailContainer.style.height = '60px';
            thumbnailContainer.style.borderRadius = '4px';
            thumbnailContainer.style.overflow = 'hidden';
            thumbnailContainer.style.flexShrink = '0';
            
            const thumbnail = document.createElement('img');
            thumbnail.src = template.image_url;
            thumbnail.alt = template.title;
            thumbnail.style.width = '100%';
            thumbnail.style.height = '100%';
            thumbnail.style.objectFit = 'cover';
            
            thumbnailContainer.appendChild(thumbnail);
            templateCard.appendChild(thumbnailContainer);
          }
          
          const templateInfo = document.createElement('div');
          templateInfo.style.flex = '1';
          
          const templateTitle = document.createElement('h3');
          templateTitle.textContent = template.title;
          templateTitle.style.margin = '0 0 4px';
          templateTitle.style.fontSize = '1rem';
          
          templateInfo.appendChild(templateTitle);
          
          if (template.description) {
            const templateDesc = document.createElement('p');
            templateDesc.textContent = template.description;
            templateDesc.style.margin = '0';
            templateDesc.style.fontSize = '0.85rem';
            templateDesc.style.color = 'var(--text-secondary)';
            templateInfo.appendChild(templateDesc);
          }
          
          templateCard.appendChild(templateInfo);
          
          if (template.is_default) {
            const defaultBadge = document.createElement('span');
            defaultBadge.textContent = 'افتراضي';
            defaultBadge.style.fontSize = '0.75rem';
            defaultBadge.style.padding = '2px 6px';
            defaultBadge.style.backgroundColor = 'var(--primary)';
            defaultBadge.style.color = 'white';
            defaultBadge.style.borderRadius = '10px';
            templateCard.appendChild(defaultBadge);
          }
          
          // إضافة التحديد المبدئي للقالب الافتراضي
          if (template.is_default) {
            templateCard.classList.add('selected');
            templateCard.style.border = '2px solid var(--primary)';
          }
          
          // إضافة حدث النقر لتحديد القالب
          templateCard.addEventListener('click', () => {
            // إزالة التحديد من جميع القوالب
            document.querySelectorAll('.template-option').forEach(card => {
              card.classList.remove('selected');
              card.style.border = card.classList.contains('default-template') 
                ? '1px solid var(--primary)' 
                : '1px solid var(--border-color)';
            });
            
            // تحديد القالب المختار
            templateCard.classList.add('selected');
            templateCard.style.border = '2px solid var(--primary)';
            
            // تخزين معرف القالب المحدد
            selectedTemplateId = template.id;
          });
          
          templatesList.appendChild(templateCard);
        });
        
        // إضافة أزرار التحكم
        const actionButtons = document.createElement('div');
        actionButtons.style.display = 'flex';
        actionButtons.style.justifyContent = 'flex-end';
        actionButtons.style.gap = '12px';
        actionButtons.style.marginTop = '24px';
        
        const cancelButton = document.createElement('button');
        cancelButton.textContent = 'إلغاء';
        cancelButton.style.padding = '8px 16px';
        cancelButton.style.borderRadius = '6px';
        cancelButton.style.border = 'none';
        cancelButton.style.backgroundColor = 'var(--bg-secondary)';
        cancelButton.style.color = 'var(--text-secondary)';
        cancelButton.style.cursor = 'pointer';
        cancelButton.addEventListener('click', () => {
          document.body.removeChild(modalOverlay);
        });
        
        const confirmButton = document.createElement('button');
        confirmButton.textContent = 'إرسال طلب الموافقة';
        confirmButton.style.padding = '8px 16px';
        confirmButton.style.borderRadius = '6px';
        confirmButton.style.border = 'none';
        confirmButton.style.backgroundColor = 'var(--primary)';
        confirmButton.style.color = 'white';
        confirmButton.style.cursor = 'pointer';
        confirmButton.addEventListener('click', async () => {
          // إغلاق الحوار
          document.body.removeChild(modalOverlay);
          
          // استخدام القالب المحدد أو الافتراضي
          const templateToUse = templates.find(t => t.id === selectedTemplateId) || defaultTemplate;
          
          if (templateToUse) {
            templateTitle = templateToUse.title;
            imageUrl = templateToUse.image_url;
          }
          
          // الآن نرسل طلب الموافقة باستخدام القالب المحدد
          await sendOptInRequest();
        });
        
        actionButtons.appendChild(cancelButton);
        actionButtons.appendChild(confirmButton);
        
        // تجميع الحوار
        modalContent.appendChild(modalHeader);
        modalContent.appendChild(modalInstructions);
        modalContent.appendChild(templatesList);
        modalContent.appendChild(actionButtons);
        modalOverlay.appendChild(modalContent);
        
        // إضافة الحوار إلى الصفحة
        document.body.appendChild(modalOverlay);
        
        // تعيين القالب الافتراضي كمحدد
        if (defaultTemplate) {
          selectedTemplateId = defaultTemplate.id;
        } else if (templates.length > 0) {
          selectedTemplateId = templates[0].id;
        }
        
        // إيقاف العملية هنا، سيتم استكمالها بعد اختيار القالب
        return;
      } else {
        // إذا لم يكن هناك قوالب، نستمر بالطريقة القديمة مباشرة
        await sendOptInRequest();
      }
      
      // دالة إرسال طلب الموافقة
      async function sendOptInRequest() {
        // إظهار مؤشر تحميل
        setLoading(true);
        
        try {
          // استدعاء نقطة النهاية لإرسال طلب الموافقة عبر Facebook API
          const response = await api.post(`facebook/customer/${customerId}/request-marketing-optin`, {
            title: templateTitle,
            imageUrl: imageUrl
          });
          
          if (response.data.success) {
            // تحديث حالة العميل محلياً إلى "معلق"
            setCustomers(prevCustomers => 
              prevCustomers.map(customer => 
                customer.psid === customerId 
                  ? { ...customer, marketing_opt_in_status: 'PENDING' } 
                  : customer
              )
            );
            
            // إعادة تطبيق التجزئة للحصول على عرض محدّث
            applyPagination();
            
            // رسالة نجاح للمستخدم
            let successMessage = "تم إرسال طلب الموافقة على الرسائل التسويقية بنجاح. سيحتاج العميل إلى الموافقة على الطلب في ماسنجر.";
            
            if (customer && customer.marketing_opt_in_status === 'PENDING') {
              successMessage = "تم إرسال طلب موافقة جديد بنجاح. يُرجى ملاحظة أن Facebook قد يحد من عدد الطلبات المسموح بها (10 طلبات كحد أقصى خلال 7 أيام).";
            }
            
            alert(successMessage);
          } else {
            alert(`فشل في إرسال طلب الموافقة التسويقية: ${response.data.message}`);
          }
        } catch (error) {
          console.error("❌ خطأ في إرسال طلب الموافقة التسويقية:", error);
          
          // عرض رسالة خطأ مناسبة
          let errorMessage = "حدث خطأ أثناء إرسال طلب الموافقة";
          
          if (error.response?.data?.message) {
            errorMessage = error.response.data.message;
          }
          
          alert(errorMessage);
        } finally {
          setLoading(false);
        }
      }
    } catch (error) {
      console.error("❌ خطأ في إعداد طلب الموافقة التسويقية:", error);
      alert("حدث خطأ أثناء تحضير طلب الموافقة");
      setLoading(false);
    }
  };
  // ----------------------------------

  // دالة لتطبيق التجزئة على قائمة العملاء بناءً على وضع العرض
  const applyPagination = (sourceData = null) => {
    let dataToPaginate = sourceData || (viewMode === 'standard' ? customers : optedInCustomers) || [];
    
    // Apply label filter if set
    if (labelFilter && dataToPaginate.length > 0) {
      dataToPaginate = dataToPaginate.filter(customer => 
        customersLabels[customer.psid]?.some(label => 
          label.id === labelFilter || label.labelName === labelFilter
        )
      );
    }
    
    if (!Array.isArray(dataToPaginate) || dataToPaginate.length === 0) {
      setPaginatedCustomers([]);
      setTotalPages(1);
      setCurrentPage(1);
      return;
    }
    
    const pages = Math.ceil(dataToPaginate.length / itemsPerPage);
    setTotalPages(pages > 0 ? pages : 1);
    
    const newCurrentPage = currentPage > pages ? pages : currentPage;
    if (currentPage !== newCurrentPage && newCurrentPage > 0) {
        setCurrentPage(newCurrentPage);
    }

    const startIndex = (newCurrentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, dataToPaginate.length);
    
    const currentPageData = dataToPaginate.slice(startIndex, endIndex);
    setPaginatedCustomers(currentPageData);
  };


  // الانتقال إلى الصفحة التالية
  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // الانتقال إلى الصفحة السابقة
  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // تغيير عدد العناصر في الصفحة
  const handleItemsPerPageChange = (e) => {
    const newItemsPerPage = parseInt(e.target.value, 10);
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  // دالة لإرسال رسالة موحدة (ضمن 24 ساعة)
  const sendStandardBulkMessage = async (e) => {
    e.preventDefault();
    
    // تعديل التحقق للسماح بإرسال الرسالة إذا كان هناك وسائط
    const hasMedia = standardMessageMedia.length > 0;
    if (!standardBulkMessage.trim() && !hasMedia) {
      setStandardMessageError("يجب إدخال نص الرسالة أو إرفاق وسائط على الأقل!");
      return;
    }
    if (standardBulkMessage.length > 2000) {
      setStandardMessageError(`طول الرسالة يتجاوز الحد المسموح به! الحد الأقصى هو 2000 حرف، والرسالة الحالية تحتوي على ${standardBulkMessage.length} حرف.`);
      return;
    }
    
    try {
      setSendingStandardMessage(true);
      setStandardMessageError(null);
      setStandardMessageSent(false);
      setStandardMessageStats(null);
      
      // تحضير البيانات للإرسال
      const payload = {
        message: standardBulkMessage.trim()
      };
      
      // Separar medios por tipo
      const images = standardMessageMedia.filter(m => m.type === 'image').map(m => m.url);
      const videos = standardMessageMedia.filter(m => m.type === 'video').map(m => m.url);
      const audioClips = standardMessageMedia.filter(m => m.type === 'audio').map(m => m.url);
      
      // Añadir los medios al payload si existen
      if (images.length > 0) payload.images = images;
      if (videos.length > 0) payload.videos = videos;
      if (audioClips.length > 0) payload.audioClips = audioClips;
      
      // إضافة العملاء المحددين إذا كانت القائمة غير فارغة
      if (selectedCustomers.length > 0) {
        payload.selectedCustomerIds = selectedCustomers;
      }
      
      const response = await api.post(`facebook/send-bulk-message`, payload);
      
      if (response.data.success) {
        setStandardMessageSent(true);
        setStandardMessageStats(response.data.stats);
        setStandardBulkMessage("");
        setStandardMessageMedia([]);
        
        // إعادة تعيين قائمة العملاء المحددين
        setSelectedCustomers([]);
        setSelectAllChecked(false);
      } else {
        setStandardMessageError(response.data.message || "حدث خطأ أثناء إرسال الرسالة الموحدة");
      }
    } catch (error) {
      console.error("❌ خطأ في إرسال الرسالة الموحدة (24 ساعة):", error);
      setStandardMessageError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setSendingStandardMessage(false);
    }
  };
  
  // --- دالة لإرسال رسالة تسويقية ---
  const sendMarketingBulkMessage = async (e) => {
    e.preventDefault();
    
    // تعديل التحقق للسماح بإرسال الرسالة إذا كان هناك وسائط
    const hasMedia = marketingMessageMedia.length > 0;
    if (!marketingBulkMessage.trim() && !hasMedia) {
      setMarketingMessageError("يجب إدخال نص الرسالة أو إرفاق وسائط على الأقل!");
      return;
    }
    if (marketingBulkMessage.length > 2000) {
      setMarketingMessageError(`طول الرسالة يتجاوز الحد المسموح به! الحد الأقصى هو 2000 حرف، والرسالة الحالية تحتوي على ${marketingBulkMessage.length} حرف.`);
      return;
    }
    
    try {
      setSendingMarketingMessage(true);
      setMarketingMessageError(null);
      setMarketingMessageSent(false);
      setMarketingMessageStats(null);
      
      // تحضير البيانات للإرسال مع تصنيف الوسائط
      const payload = {
        message: marketingBulkMessage.trim()
      };
      
      // Separar medios por tipo
      const images = marketingMessageMedia.filter(m => m.type === 'image').map(m => m.url);
      const videos = marketingMessageMedia.filter(m => m.type === 'video').map(m => m.url);
      const audioClips = marketingMessageMedia.filter(m => m.type === 'audio').map(m => m.url);
      
      // Añadir los medios al payload si existen
      if (images.length > 0) payload.images = images;
      if (videos.length > 0) payload.videos = videos;
      if (audioClips.length > 0) payload.audioClips = audioClips;
      
      // إضافة العملاء المحددين إذا كانت القائمة غير فارغة
      if (selectedCustomers.length > 0) {
        payload.selectedCustomerIds = selectedCustomers;
      }
      
      const response = await api.post(`facebook/send-marketing-message`, payload);
      
      if (response.data.success) {
        setMarketingMessageSent(true);
        setMarketingMessageStats(response.data.stats);
        setMarketingBulkMessage("");
        setMarketingMessageMedia([]);
        
        // إعادة تعيين قائمة العملاء المحددين
        setSelectedCustomers([]);
        setSelectAllChecked(false);
      } else {
        setMarketingMessageError(response.data.message || "حدث خطأ أثناء إرسال الرسالة التسويقية");
      }
    } catch (error) {
      console.error("❌ خطأ في إرسال الرسالة التسويقية:", error);
      setMarketingMessageError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setSendingMarketingMessage(false);
    }
  };
  // ---------------------------------
  
  // إعادة تعيين حالة الرسالة العادية
  const resetStandardMessageState = () => {
    setStandardMessageSent(false);
    setStandardMessageError(null);
    setStandardMessageStats(null);
    setStandardMessageMedia([]);
  };
  
  // --- إعادة تعيين حالة الرسالة التسويقية ---
  const resetMarketingMessageState = () => {
    setMarketingMessageSent(false);
    setMarketingMessageError(null);
    setMarketingMessageStats(null);
    setMarketingMessageMedia([]);
  };
  // ---------------------------------------

  // Function to switch view mode and reset pagination
  const handleViewChange = async (mode) => {
      setViewMode(mode);
      setCurrentPage(1);
      // إعادة تعيين قائمة العملاء المحددين عند تغيير الوضع
      setSelectedCustomers([]);
      setSelectAllChecked(false);

      if (mode === 'marketing') {
        try {
          setLoading(true);
          setError(null);
          
          // جلب الزبائن الموافقين على الرسائل التسويقية
          const response = await api.get('facebook/marketing-customers');
          
          if (response.data.success) {
            setOptedInCustomers(response.data.customers || []);
          } else {
            setError(response.data.message || "حدث خطأ أثناء جلب قائمة الزبائن الموافقين");
          }
        } catch (error) {
          console.error("❌ خطأ في جلب قائمة الزبائن الموافقين:", error);
          setError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
        } finally {
          setLoading(false);
        }
      }
      
      applyPagination();
  };

  // Determine which customers to display based on viewMode
  const currentCustomers = viewMode === 'standard' ? customers : optedInCustomers;
  const currentTotalCustomers = currentCustomers.length;

  // دالة لجلب إعدادات الرسائل التلقائية من الخادم
  const fetchAutoReminderSettings = async () => {
    try {
      const response = await api.get('facebook/auto-reminder-settings');
      
      if (response.data.success) {
        const settings = response.data.settings;
        setAutoReminderEnabled(settings.enabled);
        setAutoReminderDelay(settings.delaySeconds);
        setAutoReminderMessage(settings.message);
        setAutoReminderMediaType(settings.mediaType || 'none');
        setAutoReminderMediaUrl(settings.mediaUrl || '');
        setAutoReminderStats(response.data.stats || {
          sent: 0,
          conversions: 0,
          pending: 0
        });
      }
    } catch (error) {
      console.error("فشل في جلب إعدادات الرسائل التلقائية:", error);
      setAutoReminderError("حدث خطأ أثناء جلب إعدادات الرسائل التلقائية");
    }
  };

  // دالة لحفظ إعدادات الرسائل التلقائية
  const saveAutoReminderSettings = async (e) => {
    // منع السلوك الافتراضي للنموذج
    if (e) e.preventDefault();
    
    console.log("📝 تم استدعاء saveAutoReminderSettings");
    console.log(`⚙️ القيم الحالية للإعدادات:
      - التفعيل: ${autoReminderEnabled}
      - المدة: ${autoReminderDelay} ثانية
      - نوع الوسائط: ${autoReminderMediaType}
      - عنوان URL للوسائط: ${autoReminderMediaUrl ? "موجود" : "غير موجود"}
    `);
    
    // تحقق إضافي من صحة المدة
    let delaySeconds = parseInt(autoReminderDelay, 10);
    if (isNaN(delaySeconds) || delaySeconds < 30) {
      console.warn("⚠️ قيمة المدة غير صالحة، سيتم تعيينها إلى 30 ثانية");
      delaySeconds = 30;
      setAutoReminderDelay(30);
    }
    
    try {
      setSavingAutoReminder(true);
      setAutoReminderError(null);
      setAutoReminderStatus(null);
      
      // تحضير بيانات الإعدادات
      const settings = {
        enabled: autoReminderEnabled,
        delaySeconds: delaySeconds, // استخدام القيمة المتحقق منها
        message: autoReminderMessage,
        mediaType: autoReminderMediaType,
        mediaUrl: autoReminderMediaUrl
      };
      
      console.log("🔄 جاري حفظ إعدادات التذكير التلقائي:", settings);
      
      const response = await api.post('facebook/auto-reminder-settings', settings);
      
      console.log("🔙 استجابة الخادم:", response.data);
      
      if (response.data.success) {
        console.log("✅ تم حفظ الإعدادات بنجاح:", response.data);
        
        // تحديث البيانات في الحالة المحلية
        setAutoReminderEnabled(response.data.settings.enabled);
        setAutoReminderDelay(response.data.settings.delaySeconds);
        setAutoReminderMessage(response.data.settings.message);
        setAutoReminderMediaType(response.data.settings.mediaType);
        setAutoReminderMediaUrl(response.data.settings.mediaUrl);
        
        console.log(`🔄 تم تحديث البيانات المحلية: 
          - التفعيل: ${response.data.settings.enabled}
          - المدة: ${response.data.settings.delaySeconds} ثانية
          - نوع الوسائط: ${response.data.settings.mediaType}
          - عنوان URL للوسائط: ${response.data.settings.mediaUrl ? "موجود" : "غير موجود"}
        `);
        
        // عرض رسالة النجاح
        setAutoReminderStatus("تم حفظ الإعدادات بنجاح");
        
        // تحديث الإحصائيات إذا كانت موجودة
        if (response.data.stats) {
          setAutoReminderStats(response.data.stats);
        }
        
        // إغلاق الإعدادات بعد فترة وجيزة
        setTimeout(() => {
          setShowAutoReminderSettings(false);
          setAutoReminderStatus(null);
        }, 2000);
      } else {
        console.error("❌ فشل في حفظ الإعدادات: ", response.data.message);
        setAutoReminderError(response.data.message || "حدث خطأ أثناء حفظ الإعدادات");
      }
    } catch (error) {
      console.error("❌ خطأ في حفظ إعدادات الرسائل التلقائية:", error);
      console.error("تفاصيل الخطأ:", error.response?.data || error.message);
      setAutoReminderError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setSavingAutoReminder(false);
    }
  };

  // دالة لرفع وسائط التذكير التلقائي (صورة أو فيديو)
  const handleMediaUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setSelectedMediaFile(file);
    
    // التحقق من نوع الملف
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    
    if (!isVideo && !isImage) {
      setAutoReminderError("نوع الملف غير مدعوم. يجب أن يكون صورة أو فيديو.");
      return;
    }
    
    try {
      setUploadingMedia(true);
      setAutoReminderError(null);
      
      const formData = new FormData();
      formData.append('media', file);
      
      const response = await api.post('facebook/auto-reminder-media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (response.data.success) {
        setAutoReminderMediaType(response.data.mediaType);
        setAutoReminderMediaUrl(response.data.mediaUrl);
        setAutoReminderStatus("تم رفع الوسائط بنجاح");
        
        setTimeout(() => {
          setAutoReminderStatus(null);
        }, 2000);
      } else {
        setAutoReminderError(response.data.message || "حدث خطأ أثناء رفع الوسائط");
      }
    } catch (error) {
      console.error("فشل في رفع وسائط التذكير:", error);
      setAutoReminderError(error.response?.data?.message || "حدث خطأ أثناء رفع الملف");
    } finally {
      setUploadingMedia(false);
    }
  };

  // دالة لحذف وسائط التذكير التلقائي
  const handleDeleteMedia = async () => {
    try {
      setUploadingMedia(true);
      setAutoReminderError(null);
      
      const response = await api.delete('facebook/auto-reminder-media');
      
      if (response.data.success) {
        setAutoReminderMediaType('none');
        setAutoReminderMediaUrl('');
        setSelectedMediaFile(null);
        setAutoReminderStatus("تم حذف الوسائط بنجاح");
        
        setTimeout(() => {
          setAutoReminderStatus(null);
        }, 2000);
      } else {
        setAutoReminderError(response.data.message || "حدث خطأ أثناء حذف الوسائط");
      }
    } catch (error) {
      console.error("فشل في حذف وسائط التذكير:", error);
      setAutoReminderError(error.response?.data?.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setUploadingMedia(false);
    }
  };

  // Función para actualizar la asociación de etiquetas para cada cliente
  const updateCustomerLabels = async () => {
    try {
      console.log("🏷️ جاري تحديث تصنيفات العملاء...");
      
      // جلب تصنيفات العملاء من الخادم بدون مزامنة
      const result = await fetchCustomerLabelsAPI({ sync: false });
      
      if (result.success) {
        // عرض ملاحظة حول ميزة المزامنة غير المدعومة إذا كانت موجودة
        if (result.message && result.message.includes("غير مدعومة")) {
          console.info("ℹ️ " + result.message);
        }
        
        // تصفية التصنيفات التي تبدأ بـ 'ad_id'
        const filteredLabels = {};
        
        // لكل عميل، تصفية تصنيفاته
        Object.keys(result.customerLabels || {}).forEach(psid => {
          filteredLabels[psid] = (result.customerLabels[psid] || [])
            .filter(label => !label.labelName || !label.labelName.startsWith('ad_id'));
        });
        
        // تحديث الحالة بالتصنيفات المصفاة
        setCustomersLabels(filteredLabels);
        console.log("✅ تم تحديث تصنيفات العملاء بنجاح");
      } else {
        console.error("❌ فشل في جلب تصنيفات العملاء:", result.message);
      }
    } catch (error) {
      console.error("❌ خطأ في تحديث تصنيفات العملاء:", error);
    }
  };

  // Function to fetch Facebook labels
  const fetchFacebookLabels = async (showLabelsWindow = true) => {
    try {
      setFetchingLabels(true);
      setLabelsError(null);
      
      console.log(`🏷️ جاري جلب تصنيفات فيسبوك... ${showLabelsWindow ? '(سيتم عرضها)' : '(بدون عرض النافذة)'}`);
      
      const result = await fetchLabelsFromAPI();
      
      if (result.success) {
        // Filter out labels that start with "ad_id"
        const filteredLabels = result.labels.filter(label => 
          !label.page_label_name || !label.page_label_name.startsWith('ad_id')
        );
        
        setFacebookLabels(filteredLabels);
        // Solo mostrar la ventana si se especifica explícitamente
        if (showLabelsWindow) {
          setShowFacebookLabels(true);
        }
        console.log(`✅ تم جلب ${filteredLabels.length} تصنيف من فيسبوك (تم استبعاد التصنيفات التي تبدأ بـ "ad_id")`);
        
        // Actualizar también las etiquetas de los clientes
        await updateCustomerLabels();
      } else {
        setLabelsError(result.message || "حدث خطأ أثناء جلب تصنيفات فيسبوك");
      }
    } catch (error) {
      console.error("❌ خطأ في جلب تصنيفات فيسبوك:", error);
      setLabelsError(error.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setFetchingLabels(false);
    }
  };
  
  // Reset labels state
  const resetLabelsState = () => {
    setShowFacebookLabels(false);
    setLabelsError(null);
    setNewLabelName('');
    setLabelCreationSuccess(null);
  };
  
  // Function to create a new Facebook label
  const createFacebookLabel = async (e) => {
    e.preventDefault();
    
    if (!newLabelName || newLabelName.trim() === '') {
      setLabelsError("اسم التصنيف مطلوب ولا يمكن أن يكون فارغاً");
      return;
    }
    
    // Prevent creating labels that start with "ad_id"
    if (newLabelName.trim().startsWith('ad_id')) {
      setLabelsError("لا يمكن إنشاء تصنيفات تبدأ بـ 'ad_id'، هذه التصنيفات مخصصة للاستخدام الداخلي");
      return;
    }
    
    try {
      setIsCreatingLabel(true);
      setLabelsError(null);
      setLabelCreationSuccess(null);
      
      console.log(`🏷️ جاري إنشاء تصنيف جديد باسم: "${newLabelName}"`);
      
      const result = await createLabelAPI(newLabelName);
      
      if (result.success) {
        console.log(`✅ تم إنشاء التصنيف "${newLabelName}" بنجاح!`);
        setLabelCreationSuccess(result.message);
        setNewLabelName('');
        
        // Add the new label to the list
        setFacebookLabels(prevLabels => [...prevLabels, result.label]);
        
        // Clear success message after a few seconds
        setTimeout(() => {
          setLabelCreationSuccess(null);
        }, 3000);
      } else {
        console.error(`❌ فشل في إنشاء التصنيف:`, result.message);
        setLabelsError(result.message);
      }
    } catch (error) {
      console.error("❌ خطأ في إنشاء تصنيف فيسبوك:", error);
      setLabelsError(error.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setIsCreatingLabel(false);
    }
  };
  
  // Function to open the associate label dialog for a specific customer
  const openAssociateLabelDialog = (customerId, customerName) => {
    setSelectedCustomerForLabel(customerId);
    setSelectedLabel('');
    setShowAssociateLabel(true);
    setLabelAssociationSuccess(null);
  };
  
  // Function to associate a label with a customer
  const associateLabelWithCustomer = async (e) => {
    e.preventDefault();
    
    if (!selectedLabel) {
      setLabelsError("يرجى اختيار تصنيف لربطه بالمستخدم");
      return;
    }
    
    try {
      setIsAssociatingLabel(true);
      setLabelsError(null);
      setLabelAssociationSuccess(null);
      
      console.log(`🏷️ جاري ربط التصنيف (${selectedLabel}) بالمستخدم (${selectedCustomerForLabel})...`);
      
      const result = await associateLabelAPI(selectedLabel, selectedCustomerForLabel);
      
      if (result.success) {
        console.log(`✅ تم ربط التصنيف بالمستخدم بنجاح!`);
        setLabelAssociationSuccess(result.message);
        
        // تحديث واجهة المستخدم
        if (result.savedInDb) {
          // Add label to customer's labels in our state
          const selectedLabelObj = facebookLabels.find(l => l.id === selectedLabel);
          if (selectedLabelObj) {
            setCustomersLabels(prev => ({
              ...prev,
              [selectedCustomerForLabel]: [...(prev[selectedCustomerForLabel] || []), {
                id: selectedLabelObj.id,
                labelName: selectedLabelObj.page_label_name
              }]
            }));
          }
        } else {
          // إذا لم يتم الحفظ في قاعدة البيانات، نقوم بتحديث البيانات من الخادم
          await updateCustomerLabels();
        }
        
        // Clear success message and close dialog after a few seconds
        setTimeout(() => {
          setLabelAssociationSuccess(null);
          setShowAssociateLabel(false);
        }, 3000);
      } else {
        console.error(`❌ فشل في ربط التصنيف بالمستخدم:`, result.message);
        setLabelsError(result.message);
      }
    } catch (error) {
      console.error("❌ خطأ في ربط التصنيف بالمستخدم:", error);
      setLabelsError(error.message || "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setIsAssociatingLabel(false);
    }
  };

  // Function to handle label filter change
  const handleLabelFilterChange = (e) => {
    setLabelFilter(e.target.value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  // إضافة حالات جديدة للنافذة المنبثقة للحقول المخصصة
  const [showCustomFieldsModal, setShowCustomFieldsModal] = useState(false);
  const [selectedCustomerForFields, setSelectedCustomerForFields] = useState(null);
  const [customFields, setCustomFields] = useState([]);
  const [customerFields, setCustomerFields] = useState([]);
  const [loadingFields, setLoadingFields] = useState(false);
  const [fieldError, setFieldError] = useState(null);

  // دالة لفتح نافذة الحقول المخصصة
  const openCustomFieldsModal = async (customer) => {
    try {
      setLoadingFields(true);
      setFieldError(null);
      setSelectedCustomerForFields(customer);
      setShowCustomFieldsModal(true);

      // جلب قائمة الحقول المخصصة
      const fieldsResponse = await api.get('custom-fields');
      console.log('📝 الحقول المخصصة المتاحة:', fieldsResponse.data);
      setCustomFields(fieldsResponse.data.data || []);

      // جلب قيم الحقول المخصصة للعميل
      const customerFieldsResponse = await api.get(`customers/${customer.psid}/custom-fields`);
      console.log('📝 قيم الحقول المخصصة للعميل:', customerFieldsResponse.data);
      setCustomerFields(customerFieldsResponse.data.data || []);
    } catch (error) {
      console.error('❌ خطأ في جلب الحقول المخصصة:', error);
      setFieldError(error.response?.data?.message || 'حدث خطأ في جلب الحقول المخصصة');
    } finally {
      setLoadingFields(false);
    }
  };

  // إضافة حالة للقيم المؤقتة
  const [tempFieldValues, setTempFieldValues] = useState({});

  // دالة لتحديث القيمة المؤقتة
  const handleFieldValueChange = (fieldId, value) => {
    setTempFieldValues(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  // دالة لحفظ قيمة حقل مخصص
  const saveCustomFieldValue = async (fieldId) => {
    try {
      setLoadingFields(true);
      setFieldError(null);

      const value = tempFieldValues[fieldId];
      if (value === undefined) {
        setFieldError('الرجاء إدخال قيمة للحقل');
        return;
      }

      await api.post(`customers/${selectedCustomerForFields.psid}/custom-fields`, {
        fieldId,
        value
      });

      // تحديث قائمة الحقول المخصصة للعميل
      const response = await api.get(`customers/${selectedCustomerForFields.psid}/custom-fields`);
      setCustomerFields(response.data.data || []);

      // مسح القيمة المؤقتة بعد الحفظ
      setTempFieldValues(prev => {
        const newValues = { ...prev };
        delete newValues[fieldId];
        return newValues;
      });

      showNotification('تم حفظ قيمة الحقل بنجاح', 'success');
    } catch (error) {
      setFieldError(error.response?.data?.message || 'حدث خطأ في حفظ قيمة الحقل');
    } finally {
      setLoadingFields(false);
    }
  };

  // إضافة حالة الإشعارات
  const [notification, setNotification] = useState({ message: '', type: '' });
  const [showNotificationState, setShowNotificationState] = useState(false);

  // دالة لعرض الإشعارات
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setShowNotificationState(true);
    setTimeout(() => {
      setShowNotificationState(false);
    }, 3000);
  };

  // دالة لتنسيق التاريخ
  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  return (
    <div className="customers-page">
      {/* إضافة مكون الإشعارات */}
      {showNotificationState && (
        <div className={`notification ${notification.type}`}>
          {notification.type === 'success' && <Check size={18} />}
          {notification.type === 'error' && <AlertCircle size={18} />}
          <span>{notification.message}</span>
          <button onClick={() => setShowNotificationState(false)} className="dismiss-button">
            <X size={16} />
          </button>
        </div>
      )}

      <header className="page-header">
        <h1 className="page-title">
          {viewMode === 'standard' 
            ? 'إدارة العملاء والتواصل' 
            : 'إدارة الرسائل التسويقية'}
        </h1>
        
        {/* لوحة الإحصائيات الرئيسية */}
        <div className="stats-dashboard">
          <div className="stat-card fade-in">
            <div className="stat-header">
              <div className="stat-icon primary">
                <Users size={24} />
              </div>
              <div>
                <div className="stat-value">{customers.length}</div>
                <div className="stat-label">العملاء النشطين</div>
              </div>
            </div>
            <div className="stat-footer">
              <span className="stat-period">آخر 24 ساعة</span>
              {dataFromCache && <span className="cache-badge">من الذاكرة المؤقتة</span>}
            </div>
          </div>
          
          <div className="stat-card fade-in">
            <div className="stat-header">
              <div className="stat-icon success">
                <BellRing size={24} />
              </div>
              <div>
                <div className="stat-value">{marketingStats?.optedIn || optedInCustomers.length}</div>
                <div className="stat-label">موافقون على التسويق</div>
              </div>
            </div>
            <div className="stat-footer">
              <span className="stat-percentage">
                {((marketingStats?.optedIn || optedInCustomers.length) / Math.max(marketingStats?.total || customers.length, 1) * 100).toFixed(1)}%
              </span>
              <span className="stat-total">من إجمالي {marketingStats?.total || customers.length}</span>
            </div>
          </div>
          
          <div className="stat-card fade-in">
            <div className="stat-header">
              <div className="stat-icon warning">
                <MailQuestion size={24} />
              </div>
              <div>
                <div className="stat-value">{marketingStats.pending}</div>
                <div className="stat-label">طلبات معلقة</div>
              </div>
            </div>
          </div>
          
          {/* إضافة بطاقة إحصائيات الرسائل التلقائية */}
          <div className="stat-card fade-in auto-reminders">
            <div className="stat-header">
              <div className={`stat-icon ${autoReminderEnabled ? 'info' : 'gray'}`}>
                <Clock size={24} />
              </div>
              <div>
                <div className="stat-value">{autoReminderStats.sent || 0}</div>
                <div className="stat-label">رسائل تذكير تلقائية</div>
              </div>
            </div>
            <div className="stat-footer auto-reminder-status">
              <button 
                className={`auto-reminder-toggle ${autoReminderEnabled ? 'active' : ''}`}
                onClick={() => setAutoReminderEnabled(!autoReminderEnabled)}
                title={autoReminderEnabled ? 'التذكير التلقائي مفعّل' : 'التذكير التلقائي معطّل'}
              >
                {autoReminderEnabled ? <PlayCircle size={18} /> : <PauseCircle size={18} />}
                <span>{autoReminderEnabled ? 'التذكير مفعّل' : 'التذكير معطّل'}</span>
              </button>
              <button 
                className="settings-button"
                onClick={() => setShowAutoReminderSettings(true)}
                title="إعدادات التذكير التلقائي"
              >
                <Settings size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* شريط الإجراءات */}
      <div className="actions-bar">
        <div className="view-toggle">
          <button 
            className={`view-toggle-button ${viewMode === 'standard' ? 'active' : ''}`}
            onClick={() => handleViewChange('standard')}
          >
            <MessageCircle size={18} />
            <span>الرسائل العادية</span>
          </button>
          <button 
            className={`view-toggle-button ${viewMode === 'marketing' ? 'active' : ''}`}
            onClick={() => handleViewChange('marketing')}
          >
            <BellRing size={18} />
            <span>الرسائل التسويقية</span>
          </button>
        </div>
        
        <button 
          className="btn btn-secondary"
          onClick={() => fetchCustomers(true)}
          disabled={loading || isUpdatingList}
        >
          <RefreshCw size={18} className={loading ? "spin" : ""} />
          <span>تحديث القائمة</span>
        </button>
        
        <button 
          className="btn btn-secondary"
          onClick={resetInvalidPsids}
          disabled={loading || isUpdatingList}
          title="إعادة تعيين حالة PSID لجميع العملاء الذين تم تصنيفهم كغير صالحين"
        >
          <RefreshCcw size={18} className={isUpdatingList ? "spin" : ""} />
          <span>إصلاح PSID</span>
        </button>
        
        <button 
          className="btn btn-secondary"
          onClick={() => fetchFacebookLabels(true)}
          disabled={fetchingLabels}
          title="إدارة تصنيفات العملاء في فيسبوك"
        >
          <Filter size={18} className={fetchingLabels ? "spin" : ""} />
          <span>إدارة التصنيفات</span>
        </button>
      </div>

      {/* Modal for displaying Facebook labels */}
      {showFacebookLabels && (
        <div className="modal-overlay">
          <div className="modal-content facebook-labels-modal">
            <div className="modal-header">
              <h2>
                <Filter size={22} />
                تصنيفات فيسبوك
              </h2>
              <button 
                className="close-button"
                onClick={resetLabelsState}
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>
            
            {labelsError && (
              <div className="error-message">
                <AlertCircle size={22} /><span>{labelsError}</span>
                <button onClick={() => setLabelsError(null)} className="dismiss-button" aria-label="إغلاق"><X size={18} /></button>
              </div>
            )}
            
            {labelCreationSuccess && (
              <div className="success-message">
                <Check size={22} /><span>{labelCreationSuccess}</span>
              </div>
            )}
            
            {/* Form for creating a new label */}
            <div className="create-label-form">
              <h3>إنشاء تصنيف جديد</h3>
              <form onSubmit={createFacebookLabel}>
                <div className="form-group">
                  <input 
                    type="text" 
                    value={newLabelName} 
                    onChange={(e) => setNewLabelName(e.target.value)} 
                    placeholder="اسم التصنيف الجديد" 
                    disabled={isCreatingLabel}
                    required
                  />
                  <button 
                    type="submit" 
                    className="btn-create-label" 
                    disabled={isCreatingLabel || !newLabelName.trim()}
                  >
                    {isCreatingLabel ? (
                      <Loader size={18} className="spin" />
                    ) : (
                      <PlusCircle size={18} />
                    )}
                    <span>إنشاء تصنيف</span>
                  </button>
                </div>
              </form>
            </div>
            
            <div className="labels-container">
              {fetchingLabels ? (
                <div className="loading-container">
                  <Loader size={30} className="spin" />
                  <p>جاري جلب التصنيفات...</p>
                </div>
              ) : facebookLabels.length > 0 ? (
                <div className="labels-list">
                  <table className="labels-table">
                    <thead>
                      <tr>
                        <th>معرف التصنيف</th>
                        <th>اسم التصنيف</th>
                      </tr>
                    </thead>
                    <tbody>
                      {facebookLabels
                        .filter(label => !label.page_label_name || !label.page_label_name.startsWith('ad_id'))
                        .map((label) => (
                          <tr key={label.id}>
                            <td>{label.id}</td>
                            <td>{label.page_label_name || 'بدون اسم'}</td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {facebookLabels.some(label => label.page_label_name && label.page_label_name.startsWith('ad_id')) && (
                    <div className="info-message">
                      <Info size={18} />
                      <span>تم استبعاد بعض التصنيفات التي تبدأ بـ "ad_id" لأنها مخصصة للاستخدام الداخلي</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="empty-state">
                  <AlertTriangle size={24} />
                  <p>لا توجد تصنيفات متاحة</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Dialog for associating a label with a customer */}
      {showAssociateLabel && (
        <div className="modal-overlay">
          <div className="modal-content associate-label-modal">
            <div className="modal-header">
              <h2>
                <Tag size={22} />
                ربط تصنيف بالعميل
              </h2>
              <button 
                className="close-button"
                onClick={() => setShowAssociateLabel(false)}
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>
            
            {labelsError && (
              <div className="error-message">
                <AlertCircle size={22} /><span>{labelsError}</span>
                <button onClick={() => setLabelsError(null)} className="dismiss-button" aria-label="إغلاق"><X size={18} /></button>
              </div>
            )}
            
            {labelAssociationSuccess && (
              <div className="success-message">
                <Check size={22} /><span>{labelAssociationSuccess}</span>
              </div>
            )}
            
            <div className="associate-label-form">
              <p>اختر تصنيفاً لربطه بالعميل: {selectedCustomerForLabel}</p>
              
              <form onSubmit={associateLabelWithCustomer}>
                <div className="form-group">
                  <select 
                    value={selectedLabel} 
                    onChange={(e) => setSelectedLabel(e.target.value)} 
                    disabled={isAssociatingLabel || facebookLabels.length === 0}
                    required
                  >
                    <option value="">-- اختر التصنيف --</option>
                    {facebookLabels
                      .filter(label => !label.page_label_name || !label.page_label_name.startsWith('ad_id'))
                      .map((label) => (
                        <option key={label.id} value={label.id}>
                          {label.page_label_name || 'تصنيف بدون اسم'} (ID: {label.id})
                        </option>
                    ))}
                  </select>
                  
                  <button 
                    type="submit" 
                    className="btn-associate-label" 
                    disabled={isAssociatingLabel || !selectedLabel}
                  >
                    {isAssociatingLabel ? (
                      <Loader size={18} className="spin" />
                    ) : (
                      <Tag size={18} />
                    )}
                    <span>ربط التصنيف</span>
                  </button>
                </div>
              </form>
              
              {facebookLabels.filter(label => !label.page_label_name || !label.page_label_name.startsWith('ad_id')).length === 0 && (
                <div className="no-labels-warning">
                  <AlertTriangle size={18} />
                  <p>لا توجد تصنيفات متاحة. قم بإنشاء تصنيف أولاً.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* قسم إعدادات الرسائل التلقائية (معروض فقط عند النقر على زر الإعدادات) */}
      {showAutoReminderSettings && (
        <div className="message-card auto-reminder-settings-card fade-in">
          <div className="message-card-header">
            <h2 className="card-title">
              <Clock size={24} />
              إعدادات رسائل التذكير التلقائية
            </h2>
            <button 
              className="close-button"
              onClick={() => setShowAutoReminderSettings(false)}
              aria-label="إغلاق"
            >
              <X size={20} />
            </button>
          </div>
          
          <div className="auto-reminder-info">
            <Info size={20} />
            <p>هذه الميزة تقوم بإرسال رسالة تذكير تلقائية للعملاء الذين تلقوا طلب اشتراك في الرسائل التسويقية ولم يستجيبوا بعد فترة زمنية محددة.</p>
          </div>
          
          {autoReminderError && (
            <div className="error-message">
              <AlertCircle size={22} /><span>{autoReminderError}</span>
              <button onClick={() => setAutoReminderError(null)} className="dismiss-button" aria-label="إغلاق"><X size={18} /></button>
            </div>
          )}
          
          {autoReminderStatus && (
            <div className="success-message">
              <Check size={22} /><span>{autoReminderStatus}</span>
            </div>
          )}
          
          <form onSubmit={(e) => {
            e.preventDefault();
            saveAutoReminderSettings(e);
          }} className="auto-reminder-form">
            <div className="form-row">
              <div className="toggle-switch-container">
                <label htmlFor="autoReminderEnabled" className="toggle-label">تفعيل رسائل التذكير التلقائية:</label>
                <div className="toggle-switch">
                  <input
                    type="checkbox"
                    id="autoReminderEnabled"
                    checked={autoReminderEnabled}
                    onChange={() => setAutoReminderEnabled(!autoReminderEnabled)}
                  />
                  <label htmlFor="autoReminderEnabled"></label>
                </div>
              </div>
            </div>
            
            <div className="form-row">
              <label htmlFor="autoReminderDelay">الفترة الزمنية قبل إرسال التذكير (ثواني):</label>
              <input
                type="number"
                id="autoReminderDelay"
                value={autoReminderDelay}
                onChange={(e) => {
                  // منع القيم الأقل من 30
                  const value = Math.max(30, parseInt(e.target.value) || 30);
                  setAutoReminderDelay(value);
                }}
                disabled={!autoReminderEnabled}
                min="30"
                max="86400"
                placeholder="أدخل الوقت بالثواني (30-86400)"
                required
                className="number-input"
              />
              <small className="form-hint">الحد الأدنى هو 30 ثانية والحد الأقصى هو 24 ساعة (86400 ثانية)</small>
            </div>
            
            <div className="form-group">
              <label htmlFor="autoReminderMessage">نص رسالة التذكير:</label>
              <textarea
                id="autoReminderMessage"
                value={autoReminderMessage}
                onChange={(e) => setAutoReminderMessage(e.target.value)}
                placeholder="اكتب رسالة التذكير هنا..."
                rows={4}
                maxLength={1000}
                disabled={!autoReminderEnabled || savingAutoReminder}
                required
              />
              <div className="character-counter">
                <span className={autoReminderMessage.length > 900 ? "warning" : ""}>
                  {autoReminderMessage.length}/1000
                </span>
              </div>
            </div>
            
            {/* إضافة قسم تحميل الوسائط وإعدادها */}
            <div className="form-group media-upload-section">
              <label>الوسائط المرفقة:</label>
              
              <div className="media-type-selector">
                <div className="media-type-option">
                  <input
                    type="radio"
                    id="mediaTypeNone"
                    name="mediaType"
                    value="none"
                    checked={autoReminderMediaType === 'none'}
                    onChange={() => setAutoReminderMediaType('none')}
                    disabled={!autoReminderEnabled || savingAutoReminder || uploadingMedia}
                  />
                  <label htmlFor="mediaTypeNone">بدون وسائط</label>
                </div>
                
                <div className="media-type-option">
                  <input
                    type="radio"
                    id="mediaTypeImage"
                    name="mediaType"
                    value="image"
                    checked={autoReminderMediaType === 'image'}
                    onChange={() => autoReminderMediaUrl ? setAutoReminderMediaType('image') : fileInputRef.current.click()}
                    disabled={!autoReminderEnabled || savingAutoReminder || uploadingMedia}
                  />
                  <label htmlFor="mediaTypeImage">صورة</label>
                </div>
                
                <div className="media-type-option">
                  <input
                    type="radio"
                    id="mediaTypeVideo"
                    name="mediaType"
                    value="video"
                    checked={autoReminderMediaType === 'video'}
                    onChange={() => autoReminderMediaUrl ? setAutoReminderMediaType('video') : fileInputRef.current.click()}
                    disabled={!autoReminderEnabled || savingAutoReminder || uploadingMedia}
                  />
                  <label htmlFor="mediaTypeVideo">فيديو</label>
                </div>
              </div>
              
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleMediaUpload}
                accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/x-msvideo,video/x-ms-wmv"
                disabled={!autoReminderEnabled || savingAutoReminder || uploadingMedia}
              />
              
              {autoReminderMediaType !== 'none' && autoReminderMediaUrl && (
                <div className="media-preview">
                  {autoReminderMediaType === 'image' ? (
                    <img src={autoReminderMediaUrl} alt="الصورة المرفقة" />
                  ) : (
                    <video src={autoReminderMediaUrl} controls />
                  )}
                  
                  <div className="media-actions">
                    <button 
                      type="button" 
                      className="btn-icon delete-media" 
                      onClick={handleDeleteMedia}
                      disabled={savingAutoReminder || uploadingMedia}
                    >
                      <Trash2 size={18} />
                      <span>حذف الوسائط</span>
                    </button>
                    
                    <button 
                      type="button" 
                      className="btn-icon change-media" 
                      onClick={() => fileInputRef.current.click()}
                      disabled={savingAutoReminder || uploadingMedia}
                    >
                      <Upload size={18} />
                      <span>تغيير {autoReminderMediaType === 'image' ? 'الصورة' : 'الفيديو'}</span>
                    </button>
                  </div>
                </div>
              )}
              
              {autoReminderMediaType !== 'none' && !autoReminderMediaUrl && (
                <div className="media-upload-placeholder">
                  <button 
                    type="button" 
                    className="upload-media-btn"
                    onClick={() => fileInputRef.current.click()}
                    disabled={savingAutoReminder || uploadingMedia}
                  >
                    {uploadingMedia ? (
                      <>
                        <Loader className="spin-animation" size={18} />
                        <span>جاري الرفع...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={18} />
                        <span>اضغط لرفع {autoReminderMediaType === 'image' ? 'صورة' : 'فيديو'}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
              
              {autoReminderMediaType === 'none' && (
                <div className="media-upload-info">
                  <Info size={18} />
                  <p>يمكنك إرفاق صورة أو فيديو للظهور بعد نص الرسالة التذكيرية من خلال اختيار النوع المناسب أعلاه.</p>
                </div>
              )}
            </div>
            
            {/* عرض إحصائيات الرسائل التذكيرية */}
            {autoReminderStats && (
              <div className="auto-reminder-stats">
                <h3>إحصائيات الرسائل التذكيرية</h3>
                <div className="stats-grid">
                  <div className="stat-item">
                    <span className="stat-label">الرسائل المرسلة:</span>
                    <span className="stat-value">{autoReminderStats.sent || 0}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">التحويلات الناجحة:</span>
                    <span className="stat-value">{autoReminderStats.conversions || 0}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">الرسائل المعلقة:</span>
                    <span className="stat-value">{autoReminderStats.pending || 0}</span>
                  </div>
                </div>
              </div>
            )}
            
            <div className="form-actions">
              <button 
                type="submit" 
                className="submit-button auto-reminder-submit" 
                disabled={savingAutoReminder || uploadingMedia}
              >
                {savingAutoReminder ? (
                  <>
                    <Loader className="spin-animation" size={18} />
                    <span>جاري الحفظ...</span>
                  </>
                ) : (
                  <>
                    <CheckSquare size={18} />
                    <span>حفظ الإعدادات</span>
                  </>
                )}
              </button>
              
              <button 
                type="button" 
                className="cancel-button" 
                onClick={() => setShowAutoReminderSettings(false)}
                disabled={savingAutoReminder || uploadingMedia}
              >
                <X size={18} />
                <span>إلغاء</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* بطاقة إرسال الرسائل */}
      {viewMode === 'standard' ? (
        <div className="message-card fade-in">
          <div className="message-card-header">
            <h2 className="card-title">
              <MessageCircle size={24} />
              إرسال رسالة موحدة
            </h2>
            <div className="message-stats">
              <span className="total-badge">{currentTotalCustomers} عميل</span>
              {selectedCustomers.length > 0 && (
                <span className="selected-badge">
                  <Check size={16} />
                  {selectedCustomers.length} محدد
                </span>
              )}
            </div>
          </div>
          
          <div className="message-form">
            {standardMessageSent && standardMessageStats && (
              <div className="success-message-stats">
                <div className="success-icon"><Check size={24} strokeWidth={2.5} /></div>
                <div className="success-content">
                  <h3>تم إرسال الرسالة العادية بنجاح!</h3>
                  <p><strong>{standardMessageStats.sentCount}</strong> من أصل <strong>{standardMessageStats.selectedCustomers || standardMessageStats.totalCustomers}</strong> زبون</p>
                  {standardMessageStats.failedCount > 0 && ( <p className="warning-text"><AlertTriangle size={18} />لم يتم إرسال {standardMessageStats.failedCount} رسالة.</p> )}
                  <button onClick={resetStandardMessageState} className="action-button success-action"><X size={16} /><span>إرسال رسالة جديدة</span></button>
                </div>
              </div>
            )}
            
            {/* زر إضافي لإرسال رسالة جديدة في حالة النجاح */}
            {standardMessageSent && (
              <div className="new-message-button-container" style={{margin: '1rem 0', textAlign: 'center'}}>
                <button 
                  onClick={resetStandardMessageState} 
                  className="submit-button" 
                  style={{padding: '10px 20px'}}
                >
                  <Send size={18} />
                  <span>إرسال رسالة عادية جديدة</span>
                </button>
              </div>
            )}
            
            {standardMessageError && (
              <div className="error-message">
                <AlertCircle size={22} /><span>{standardMessageError}</span>
                <button onClick={() => setStandardMessageError(null)} className="dismiss-button" aria-label="إغلاق"><X size={18} /></button>
              </div>
            )}
            
            {!standardMessageSent && (
              <form onSubmit={sendStandardBulkMessage} className="bulk-message-form">
                <div className="form-group">
                  <div className="form-header">
                    <label htmlFor="standardBulkMessage">نص الرسالة:</label>
                    <button type="button" className="message-examples-toggle" onClick={() => setShowStandardMessageExamples(!showStandardMessageExamples)}>
                      {showStandardMessageExamples ? 'إخفاء الأمثلة' : 'عرض أمثلة للرسائل'}
                    </button>
                  </div>
                  
                  {showStandardMessageExamples && (
                    <div className="message-examples">
                      <h4>أمثلة للرسائل:</h4>
                      <div className="examples-list">
                        {messageExamples.map((example, index) => (
                          <div key={index} className="example-item" onClick={() => selectStandardMessageExample(example)}>
                            {example}
                          </div>
                        ))}
                      </div>
                      
                      <div className="variables-help">
                        <h4>المتغيرات المتاحة:</h4>
                        <p>يمكنك استخدام المتغيرات التالية في رسالتك:</p>
                        <ul>
                          <li><code>{`{full_name}`}</code> - الاسم الكامل للعميل</li>
                          <li><code>{`{phone_number}`}</code> - رقم الهاتف</li>
                          <li><code>{`{email}`}</code> - البريد الإلكتروني</li>
                        </ul>
                        <p>مثال: مرحباً {`{full_name}`}! كيف حالك اليوم؟</p>
                      </div>
                    </div>
                  )}
                  
                  <textarea
                    id="standardBulkMessage"
                    value={standardBulkMessage}
                    onChange={(e) => setStandardBulkMessage(e.target.value)}
                    placeholder="اكتب رسالتك هنا. يمكنك استخدام المتغيرات مثل {full_name} للتخصيص..."
                    rows={5}
                    maxLength={2000}
                    disabled={sendingStandardMessage}
                    required={standardMessageMedia.length === 0}
                  />
                  <div className="character-counter">
                    <span className={standardBulkMessage.length > 1900 ? "warning" : ""}>
                      {standardBulkMessage.length}/2000
                    </span>
                  </div>

                  {/* إضافة مكون رفع الصور */}
                  <MediaUploader
                    onMediaUploaded={setStandardMessageMedia}
                    maxFiles={10}
                  />
                </div>
                
                <div className="form-actions">
                  <button type="submit" className="submit-button" disabled={sendingStandardMessage || (!currentTotalCustomers && selectedCustomers.length === 0)}>
                    {sendingStandardMessage ? (
                      <>
                        <Loader className="spin-animation" size={18} />
                        <span>جاري الإرسال...</span>
                      </>
                    ) : (
                      <>
                        <Send size={18} />
                        <span>
                          {selectedCustomers.length > 0 
                            ? `إرسال الرسالة لـ ${selectedCustomers.length} زبون محدد`
                            : 'إرسال الرسالة للزبائن'}
                          {standardMessageMedia.length > 0 && ` مع ${standardMessageMedia.length} وسائط`}
                        </span>
                      </>
                    )}
                  </button>
                  {sendingStandardMessage && (
                    <p className="sending-note">
                      <Loader size={16} className="spin-animation" style={{ marginLeft: '8px' }} />
                      يرجى الانتظار...
                    </p>
                  )}
                  {currentTotalCustomers === 0 && !loading && (
                    <p className="no-customers-warning">
                      <Info size={18} />
                      لا يوجد زبائن متفاعلين حالياً.
                    </p>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="message-card marketing-card fade-in">
          <div className="message-card-header">
            <h2 className="card-title">
              <BellRing size={24} />
              إرسال رسالة تسويقية
            </h2>
            <div className="message-stats">
              <span className="total-badge">{optedInCustomers.length} زبون موافق</span>
              {selectedCustomers.length > 0 && (
                <span className="selected-badge">
                  <Check size={16} />
                  {selectedCustomers.length} محدد
                </span>
              )}
            </div>
          </div>

          {marketingMessageSent && marketingMessageStats && (
            <div className="success-message-stats">
              <div className="success-icon"><Check size={24} strokeWidth={2.5} /></div>
              <div className="success-content">
                  <h3>تم إرسال الرسالة التسويقية بنجاح!</h3>
                  <p><strong>{marketingMessageStats.sentCount}</strong> من أصل <strong>{marketingMessageStats.totalCustomers}</strong> زبون موافق</p>
                  {marketingMessageStats.failedCount > 0 && ( <p className="warning-text"><AlertTriangle size={18} />لم يتم إرسال {marketingMessageStats.failedCount} رسالة.</p> )}
                  <button onClick={resetMarketingMessageState} className="action-button success-action"><X size={16} /><span>إرسال رسالة تسويقية جديدة</span></button>
              </div>
            </div>
          )}

          {/* زر إضافي لإرسال رسالة جديدة في حالة النجاح */}
          {marketingMessageSent && (
            <div className="new-message-button-container" style={{margin: '1rem 0', textAlign: 'center'}}>
              <button 
                onClick={resetMarketingMessageState} 
                className="submit-button marketing-submit" 
                style={{padding: '10px 20px'}}
              >
                <Send size={18} />
                <span>إرسال رسالة تسويقية جديدة</span>
              </button>
            </div>
          )}

          {marketingMessageError && (
              <div className="error-message">
                  <AlertCircle size={22} /><span>{marketingMessageError}</span>
                  <button onClick={() => setMarketingMessageError(null)} className="dismiss-button" aria-label="إغلاق"><X size={18} /></button>
              </div>
          )}

          {!marketingMessageSent && (
              <form onSubmit={sendMarketingBulkMessage} className="bulk-message-form">
                  <div className="form-group">
                    <div className="form-header">
                        <label htmlFor="marketingBulkMessage">نص الرسالة التسويقية:</label>
                         <button type="button" className="message-examples-toggle" onClick={() => setShowMarketingMessageExamples(!showMarketingMessageExamples)}>
                            {showMarketingMessageExamples ? 'إخفاء الأمثلة' : 'عرض أمثلة للرسائل'}
                         </button>
                    </div>
                     {showMarketingMessageExamples && (
                        <div className="message-examples">
                            <h4>أمثلة لرسائل تسويقية:</h4>
                            <div className="examples-list">
                                {messageExamples.map((example, index) => (
                                  <div key={index} className="example-item" onClick={() => selectMarketingMessageExample(example)}>
                                    {example}
                                  </div>
                                ))}
                            </div>
                        </div>
                     )}
                    <textarea
                      id="marketingBulkMessage"
                      value={marketingBulkMessage}
                      onChange={(e) => setMarketingBulkMessage(e.target.value)}
                      placeholder="اكتب رسالتك التسويقية هنا (اختياري في حالة إرفاق وسائط)..."
                      rows={5}
                      maxLength={2000}
                      disabled={sendingMarketingMessage}
                      required={marketingMessageMedia.length === 0}
                    />
                    <div className="character-counter">
                      <span className={marketingBulkMessage.length > 1900 ? "warning" : ""}>
                        {marketingBulkMessage.length}/2000
                      </span>
                    </div>

                    {/* إضافة مكون رفع الصور */}
                    <MediaUploader
                      onMediaUploaded={setMarketingMessageMedia}
                      maxFiles={10}
                    />
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="submit-button marketing-submit" disabled={sendingMarketingMessage || optedInCustomers.length === 0}>
                       {sendingMarketingMessage ? (
                         <>
                           <Loader className="spin-animation" size={18} />
                           <span>جاري الإرسال...</span>
                         </>
                       ) : (
                         <>
                           <BellRing size={18} />
                           <span>
                             إرسال الرسالة للزبائن الموافقين
                             {marketingMessageMedia.length > 0 && ` مع ${marketingMessageMedia.length} وسائط`}
                           </span>
                         </>
                       )}
                    </button>
                    {sendingMarketingMessage && (
                      <p className="sending-note">
                        <Loader size={16} className="spin-animation" style={{ marginLeft: '8px' }} />
                        يرجى الانتظار...
                      </p>
                    )}
                    {optedInCustomers.length === 0 && !loading && (
                      <p className="no-customers-warning">
                        <Info size={18} />
                        لا يوجد زبائن موافقون حالياً.
                      </p>
                    )}
                  </div>
              </form>
          )}
        </div>
      )}
      
      {/* جدول العملاء */}
      <div className="table-container fade-in">
        <div className="table-header">
          <h2 className="section-title">
            <Users size={20} />
            {viewMode === 'standard' ? 'قائمة العملاء النشطين' : 'العملاء الموافقون على التسويق'}
          </h2>
          
          <div className="table-actions">
            <div className="label-filter">
              <select 
                value={labelFilter} 
                onChange={handleLabelFilterChange}
                className="select-control"
              >
                <option value="">جميع التصنيفات</option>
                {facebookLabels
                  .filter(label => !label.page_label_name || !label.page_label_name.startsWith('ad_id'))
                  .map(label => (
                    <option key={label.id} value={label.id}>
                      {label.page_label_name || 'تصنيف بدون اسم'}
                    </option>
                ))}
              </select>
            </div>
            
            <div className="items-per-page">
              <select 
                value={itemsPerPage} 
                onChange={handleItemsPerPageChange}
                className="select-control"
              >
                {[5, 10, 20, 50, 100].map(num => (
                  <option key={num} value={num}>{num} عميل</option>
                ))}
              </select>
            </div>
            
            <div className="pagination-info">
              {paginatedCustomers.length ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, currentTotalCustomers)} من {currentTotalCustomers}
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th width="40">
                  <div className="checkbox-container">
                    <input 
                      type="checkbox" 
                      id="selectAll" 
                      checked={selectAllChecked}
                      onChange={toggleSelectAll}
                      title="تحديد الصفحة الحالية"
                    />
                    <label htmlFor="selectAll" className="checkbox-label"></label>
                  </div>
                  {/* إضافة زر تحديد كل الزبائن */}
                  <button 
                    className="select-all-customers-btn"
                    onClick={() => {
                      const allValidCustomers = (viewMode === 'standard' ? customers : optedInCustomers)
                        .filter(customer => customer.is_valid_psid !== false)
                        .map(customer => customer.psid)
                        .filter(id => id && typeof id === 'string');
                      
                      setSelectedCustomers(allValidCustomers);
                      setSelectAllChecked(true);
                      alert(`تم تحديد ${allValidCustomers.length} عميل`);
                    }}
                    title={`تحديد كل الزبائن (${(viewMode === 'standard' ? customers : optedInCustomers).length})`}
                  >
                    تحديد الكل
                  </button>
                </th>
                <th width="40">#</th>
                <th>الاسم الكامل</th>
                <th>معرف فيسبوك (PSID)</th>
                {viewMode === 'standard' && <th>آخر تفاعل</th>}
                <th>حالة الموافقة (تسويق)</th>
                <th>التصنيف</th>
                <th width="150">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCustomers.length > 0 ? (
                paginatedCustomers.map((customer, index) => (
                  <tr key={customer.psid} className={selectedCustomers.includes(customer.psid) ? 'selected-row' : ''}>
                    <td>
                      <div className="checkbox-container">
                        <input 
                          type="checkbox" 
                          id={`select-${customer.psid}`} 
                          checked={selectedCustomers.includes(customer.psid)}
                          onChange={() => toggleCustomerSelection(customer.psid)}
                          disabled={customer.is_valid_psid === false}
                          title={customer.is_valid_psid === false ? "PSID غير صالح - لا يمكن إرسال رسائل لهذا العميل" : ""}
                        />
                        <label 
                          htmlFor={`select-${customer.psid}`} 
                          className={`checkbox-label ${customer.is_valid_psid === false ? 'checkbox-disabled' : ''}`}
                        ></label>
                      </div>
                    </td>
                    <td className="row-number">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                    <td>
                      <div className="customer-name">
                        {customer.profile_pic ? ( <img src={customer.profile_pic} alt={customer.name} className="customer-avatar"/> ) 
                        : ( <div className="customer-avatar-placeholder">{customer.name?.charAt(0) || "?"}</div> )}
                        <span>{customer.name || 'زبون بدون اسم'}</span>
                      </div>
                    </td>
                    <td className="user-id" title={customer.psid}>{customer.psid}</td>
                    {viewMode === 'standard' && (
                      <td>
                        <div className="last-activity">
                          <span className="activity-time">
                            {new Date(customer.updated_time).toLocaleString("ar", { 
                              year: 'numeric', 
                              month: 'numeric', 
                              day: 'numeric', 
                              hour: '2-digit', 
                              minute: '2-digit',
                              calendar: 'gregory'
                            })}
                          </span>
                        </div>
                      </td>
                    )}
                    <td>
                      {customer.marketing_opt_in_status === 'OPTED_IN' ? (
                        <span className="status-badge status-opted-in"><BellRing size={14} /> موافق</span>
                      ) : customer.marketing_opt_in_status === 'PENDING' ? (
                        <span className="status-badge status-pending"><Loader size={14} className="spin-animation" /> معلق</span>
                      ) : (
                        <span className="status-badge status-not-opted-in"><BellPlus size={14} /> غير موافق</span>
                      )}
                      {customer.is_valid_psid === false && (
                        <span className="status-badge status-error" title="معرّف المستخدم غير صالح">
                          <AlertCircle size={14} /> PSID غير صالح
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="customer-labels">
                        {customersLabels[customer.psid] && customersLabels[customer.psid].length > 0 ? (
                          <div className="labels-list">
                            {customersLabels[customer.psid].map(label => (
                              <span key={label.id} className="label-badge">
                                <Tag size={12} />
                                {label.labelName || 'تصنيف'}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="no-label">لا يوجد تصنيف</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button className="action-button message-action" title="إرسال رسالة مباشرة (قريباً)">
                           <MessageCircle size={18} />
                         </button>
                         {viewMode === 'standard' && customer.marketing_opt_in_status !== 'OPTED_IN' && (
                           <button 
                             className={`action-button request-opt-in-action ${customer.marketing_opt_in_status === 'PENDING' ? 'request-opt-in-pending' : ''}`} 
                             title={customer.marketing_opt_in_status === 'PENDING' ? 
                               "إعادة إرسال طلب الموافقة على الرسائل التسويقية" : 
                               "طلب الموافقة على استقبال رسائل تسويقية"}
                             onClick={() => requestMarketingOptIn(customer.psid)}
                           >
                             <MailQuestion size={18} />
                           </button>
                         )}
                         <button
                           className="action-button label-action"
                           title="ربط تصنيف بالعميل"
                           onClick={() => openAssociateLabelDialog(customer.psid, customer.name || 'العميل')}
                         >
                           <Tag size={18} />
                         </button>
                         <button 
                           className="action-button fields-action" 
                           title="إدارة الحقول المخصصة"
                           onClick={() => openCustomFieldsModal(customer)}
                         >
                           <Database size={18} />
                         </button>
                       </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={viewMode === 'standard' ? 8 : 7} className="empty-table">
                    <AlertCircle size={28} />
                    <p>
                      {viewMode === 'standard' 
                        ? (labelFilter ? 'لا يوجد زبائن مطابقين للتصنيف المحدد' : 'لا يوجد زبائن متفاعلين خلال آخر 24 ساعة')
                        : (labelFilter ? 'لا يوجد زبائن موافقون مطابقين للتصنيف المحدد' : 'لا يوجد زبائن موافقون على استقبال الرسائل التسويقية')}
                    </p>
                    {viewMode === 'standard' && !labelFilter && (
                      <button onClick={updateCustomersList} className="refresh-button" disabled={isUpdatingList}>
                        <RefreshCw size={16} /><span>تحديث البيانات</span>
                      </button>
                    )}
                    {viewMode === 'standard' && !labelFilter && (
                      <div style={{marginTop: '10px'}}>
                        <button onClick={resetInvalidPsids} className="refresh-button" disabled={isUpdatingList}>
                          <RefreshCw size={16} /><span>إعادة تعيين حالة PSID</span>
                        </button>
                      </div>
                    )}
                    {labelFilter && (
                      <button onClick={() => setLabelFilter('')} className="refresh-button">
                        <Filter size={16} /><span>إلغاء التصفية</span>
                      </button>
                    )}
                    {viewMode === 'marketing' && !labelFilter && (
                       <p style={{fontSize: '0.9em', color: 'var(--gray-500)'}}>اطلب الموافقة من الزبائن في تبويب "الرسائل العادية".</p>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* ترقيم الصفحات */}
        <div className="pagination">
          <div className="pagination-actions">
            <button 
              className="btn btn-secondary"
              onClick={() => setCurrentPage(1)} 
              disabled={currentPage === 1}
            >
              <ChevronRight size={16} />
              <ChevronRight size={16} />
            </button>
            
            <button 
              className="btn btn-secondary"
              onClick={goToPreviousPage} 
              disabled={currentPage === 1}
            >
              <ChevronRight size={16} />
              السابق
            </button>
            
            <span className="pagination-current">
              {currentPage} من {totalPages}
            </span>
            
            <button 
              className="btn btn-secondary"
              onClick={goToNextPage} 
              disabled={currentPage === totalPages}
            >
              التالي
              <ChevronLeft size={16} />
            </button>
            
            <button 
              className="btn btn-secondary"
              onClick={() => setCurrentPage(totalPages)} 
              disabled={currentPage === totalPages}
            >
              <ChevronLeft size={16} />
              <ChevronLeft size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* نافذة الحقول المخصصة */}
      {showCustomFieldsModal && selectedCustomerForFields && (
        <div className="modal-overlay">
          <div className="modal-content custom-fields-modal">
            <div className="modal-header">
              <h2>
                <Database size={22} />
                الحقول المخصصة للعميل: {selectedCustomerForFields.name || 'غير معروف'}
              </h2>
              <button 
                className="close-button"
                onClick={() => setShowCustomFieldsModal(false)}
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>

            {fieldError && (
              <div className="error-message">
                <AlertCircle size={22} /><span>{fieldError}</span>
                <button onClick={() => setFieldError(null)} className="dismiss-button" aria-label="إغلاق">
                  <X size={18} />
                </button>
              </div>
            )}

            <div className="custom-fields-container">
              {loadingFields ? (
                <div className="loading-container">
                  <Loader size={30} className="spin" />
                  <p>جاري تحميل الحقول المخصصة...</p>
                </div>
              ) : customFields.length === 0 ? (
                <div className="empty-state">
                  <AlertTriangle size={24} />
                  <p>لا توجد حقول مخصصة متاحة</p>
                </div>
              ) : (
                <div className="fields-list">
                  {customFields.map(field => {
                    const customerField = customerFields.find(cf => 
                      cf.variable === field.variable || 
                      cf.questionId === field._id
                    );
                    
                    const currentValue = tempFieldValues[field._id] !== undefined 
                      ? tempFieldValues[field._id] 
                      : (customerField?.answer || '');

                    return (
                      <div key={field._id} className="field-item">
                        <div className="field-info">
                          <h3>{field.name}</h3>
                          {field.description && <p>{field.description}</p>}
                        </div>
                        <div className="field-input">
                          {customerField || tempFieldValues[field._id] !== undefined ? (
                            <>
                              {field.type === 'select' ? (
                                <div className="field-input-group">
                                  <select
                                    value={currentValue}
                                    onChange={(e) => handleFieldValueChange(field._id, e.target.value)}
                                    disabled={loadingFields}
                                  >
                                    <option value="">-- اختر قيمة --</option>
                                    {field.options.map((option, index) => (
                                      <option key={index} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    onClick={() => saveCustomFieldValue(field._id)}
                                    disabled={loadingFields || tempFieldValues[field._id] === undefined}
                                    className="save-button"
                                  >
                                    <Check size={18} />
                                    <span>حفظ</span>
                                  </button>
                                </div>
                              ) : field.type === 'date' ? (
                                <div className="field-input-group">
                                  <input
                                    type="date"
                                    value={currentValue}
                                    onChange={(e) => handleFieldValueChange(field._id, e.target.value)}
                                    disabled={loadingFields}
                                  />
                                  <button
                                    onClick={() => saveCustomFieldValue(field._id)}
                                    disabled={loadingFields || tempFieldValues[field._id] === undefined}
                                    className="save-button"
                                  >
                                    <Check size={18} />
                                    <span>حفظ</span>
                                  </button>
                                </div>
                              ) : field.type === 'number' ? (
                                <div className="field-input-group">
                                  <input
                                    type="number"
                                    value={currentValue}
                                    onChange={(e) => handleFieldValueChange(field._id, e.target.value)}
                                    disabled={loadingFields}
                                    placeholder={`أدخل ${field.name}`}
                                  />
                                  <button
                                    onClick={() => saveCustomFieldValue(field._id)}
                                    disabled={loadingFields || tempFieldValues[field._id] === undefined}
                                    className="save-button"
                                  >
                                    <Check size={18} />
                                    <span>حفظ</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="field-value-container">
                                  <div className="field-input-group">
                                    <input
                                      type={field.type === 'email' ? 'email' : 'text'}
                                      value={currentValue}
                                      onChange={(e) => handleFieldValueChange(field._id, e.target.value)}
                                      disabled={loadingFields}
                                      placeholder={`أدخل ${field.name}`}
                                    />
                                    <button
                                      onClick={() => saveCustomFieldValue(field._id)}
                                      disabled={loadingFields || tempFieldValues[field._id] === undefined}
                                      className="save-button"
                                    >
                                      <Check size={18} />
                                      <span>حفظ</span>
                                    </button>
                                  </div>
                                  {customerField && (
                                    <small className="field-last-updated">
                                      Last update: {formatDate(customerField.answeredAt)}
                                    </small>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="add-field-value">
                              <button
                                onClick={() => handleFieldValueChange(field._id, '')}
                                disabled={loadingFields}
                                className="add-value-button"
                              >
                                <PlusCircle size={18} />
                                <span>إضافة قيمة</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers; 