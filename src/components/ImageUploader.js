import React, { useState, useRef } from 'react';
import { Image, X, Upload, AlertCircle, Loader, Info } from 'lucide-react';
import apiService from '../services/apiService';

const ImageUploader = ({ onImagesUploaded, maxImages = 5 }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadedImages, setUploadedImages] = useState([]);
  const fileInputRef = useRef(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateFiles = (files) => {
    const validFiles = [];
    const errors = [];

    Array.from(files).forEach(file => {
      // التحقق من نوع الملف
      if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
        errors.push(`الملف "${file.name}" ليس صورة صالحة`);
        return;
      }

      // التحقق من حجم الملف (25MB)
      if (file.size > 25 * 1024 * 1024) {
        errors.push(`الملف "${file.name}" أكبر من 25MB`);
        return;
      }

      validFiles.push(file);
    });

    return { validFiles, errors };
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const { files } = e.dataTransfer;
    await handleFiles(files);
  };

  const handleFileInput = async (e) => {
    const { files } = e.target;
    await handleFiles(files);
  };

  const simulateProgress = () => {
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(interval);
          return prev;
        }
        return prev + Math.floor(Math.random() * 10) + 1;
      });
    }, 300);
    
    return () => clearInterval(interval);
  };

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return;

    // التحقق من عدد الصور
    if (uploadedImages.length + files.length > maxImages) {
      setError(`يمكنك رفع ${maxImages} صور كحد أقصى`);
      return;
    }

    const { validFiles, errors } = validateFiles(files);
    
    if (errors.length > 0) {
      setError(errors.join('\n'));
      return;
    }

    if (validFiles.length === 0) return;

    setUploading(true);
    setError(null);
    
    // بدء محاكاة التقدم
    const stopProgress = simulateProgress();

    try {
      const formData = new FormData();
      validFiles.forEach(file => {
        formData.append('images', file);
      });

      // استخدام خدمة API المحسنة
      const response = await apiService.uploadImages(formData);
      
      if (response.success) {
        // إنهاء محاكاة التقدم
        stopProgress();
        setUploadProgress(100);
        
        // تأخير قليل لإظهار اكتمال الرفع
        setTimeout(() => {
          const newImages = response.data;
          const updatedImages = [...uploadedImages, ...newImages];
          setUploadedImages(updatedImages);
          onImagesUploaded(updatedImages);
          setUploading(false);
          setUploadProgress(0);
        }, 500);
      }
    } catch (error) {
      console.error('خطأ في رفع الصور:', error);
      stopProgress();
      setUploadProgress(0);
      setUploading(false);
      
      if (error.type === 'TIMEOUT_ERROR') {
        setError(`انتهت مهلة الاتصال بالخادم. ${error.details}`);
      } else if (error.type === 'NETWORK_ERROR') {
        setError(`فشل الاتصال بالخادم. ${error.details}`);
      } else {
        setError(error.message || 'حدث خطأ أثناء رفع الصور');
      }
    }
  };

  const removeImage = (index) => {
    const newImages = [...uploadedImages];
    newImages.splice(index, 1);
    setUploadedImages(newImages);
    onImagesUploaded(newImages);
  };
  
  const clearAllImages = () => {
    setUploadedImages([]);
    onImagesUploaded([]);
  };

  return (
    <div className="image-uploader">
      {apiService.isOfflineMode() && (
        <div className="offline-notice">
          <Info size={16} />
          <span>وضع التصفح بدون اتصال مُفعّل. الصور المرفوعة ستكون تجريبية فقط.</span>
        </div>
      )}
      
      {!uploading && (
        <div className="uploader-header">
          <h4 className="uploader-title">إرفاق الصور (اختياري)</h4>
          {uploadedImages.length > 0 && (
            <button type="button" onClick={clearAllImages} className="clear-images-button">
              <X size={14} /> حذف جميع الصور
            </button>
          )}
        </div>
      )}
      
      <div 
        className={`upload-area ${dragActive ? 'drag-active' : ''} ${uploading ? 'uploading' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/gif"
          onChange={handleFileInput}
          className="file-input"
          disabled={uploading}
        />

        {uploading ? (
          <div className="upload-status">
            <Loader className="spin-animation" size={24} />
            <span>جاري رفع الصور...</span>
            <div className="progress-bar-container">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
            <span className="progress-text">{uploadProgress}%</span>
          </div>
        ) : (
          <div className="upload-prompt" onClick={() => fileInputRef.current?.click()}>
            <Upload size={24} />
            <span>اسحب وأفلت الصور هنا أو انقر للاختيار</span>
            <small>JPG, PNG, GIF - حتى 25MB لكل صورة - {maxImages} صور بحد أقصى</small>
          </div>
        )}
      </div>

      {error && (
        <div className="upload-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="dismiss-button">
            <X size={16} />
          </button>
        </div>
      )}

      {uploadedImages.length > 0 && (
        <div className="uploaded-images">
          {uploadedImages.map((image, index) => (
            <div key={image.fileName} className="image-preview">
              <img src={image.url} alt={image.originalName} />
              <div className="image-preview-info">
                <span className="image-name" title={image.originalName}>
                  {image.originalName.length > 15 
                    ? image.originalName.substring(0, 12) + '...' 
                    : image.originalName}
                </span>
                <span className="image-size">{(image.size / 1024).toFixed(0)} KB</span>
              </div>
              <button onClick={() => removeImage(index)} className="remove-image">
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUploader; 