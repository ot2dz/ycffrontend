import React from 'react';
import { AlertCircle, RefreshCw, ToggleLeft, X, ExternalLink, HelpCircle } from 'lucide-react';
import { toggleOfflineMode, isOfflineMode } from '../services/apiService';

const ErrorHandler = ({ 
  error, 
  onDismiss, 
  onRetry = null,
  showToggleOfflineMode = false
}) => {
  // تحديد نوع الخطأ وتوفير خيارات الإصلاح المناسبة
  const isTimeout = error?.isTimeout || (error?.message && error?.message.includes('timeout'));
  const isNetworkError = error?.networkError || (error?.message && error?.message.includes('Network Error'));
  
  // تبديل وضع عدم الاتصال
  const handleToggleOfflineMode = () => {
    const isNowOffline = toggleOfflineMode();
    if (isNowOffline && onRetry) {
      // إعادة المحاولة بعد التبديل إلى وضع عدم الاتصال
      setTimeout(onRetry, 100);
    }
  };
  
  return (
    <div className="error-container">
      <div className="error-icon">
        <AlertCircle size={28} />
      </div>
      
      <div className="error-content">
        <h3 className="error-title">
          {isTimeout ? '❌ انتهت مهلة الاتصال' : 
           isNetworkError ? '❌ خطأ في الاتصال' : 
           '❌ حدث خطأ'}
        </h3>
        
        <p className="error-message">
          {error?.message || 'حدث خطأ غير متوقع'}
          {error?.details && <span className="error-details">{error.details}</span>}
        </p>
        
        <div className="error-actions">
          {onRetry && (
            <button onClick={onRetry} className="error-action retry">
              <RefreshCw size={16} />
              <span>إعادة المحاولة</span>
            </button>
          )}
          
          {showToggleOfflineMode && (
            <button 
              onClick={handleToggleOfflineMode} 
              className={`error-action toggle-offline ${isOfflineMode() ? 'active' : ''}`}
            >
              <ToggleLeft size={16} />
              <span>{isOfflineMode() ? 'تعطيل وضع عدم الاتصال' : 'تفعيل وضع عدم الاتصال'}</span>
            </button>
          )}
          
          <button className="error-action help">
            <HelpCircle size={16} />
            <span>مساعدة</span>
          </button>
          
          <a 
            href="https://developers.facebook.com/status/dashboard/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="error-action external"
          >
            <ExternalLink size={16} />
            <span>حالة خدمات فيسبوك</span>
          </a>
        </div>
      </div>
      
      <button onClick={onDismiss} className="error-dismiss">
        <X size={20} />
      </button>
    </div>
  );
};

export default ErrorHandler; 