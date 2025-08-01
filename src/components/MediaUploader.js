import React, { useState, useRef } from 'react';
import { Image, Video, AudioLines, X, Upload, AlertCircle, Loader, Info, File, Mic } from 'lucide-react';
import apiService from '../services/apiService';
import AudioRecorder from './AudioRecorder';
import './MediaUploader.css';

const MediaUploader = ({ onMediaUploaded, maxFiles = 5 }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadedMedia, setUploadedMedia] = useState([]);
  const [showRecorder, setShowRecorder] = useState(false);
  
  const fileInputRef = useRef(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // Estado para seguir los contadores por tipo de medio
  const [mediaCount, setMediaCount] = useState({
    images: 0,
    videos: 0,
    audio: 0
  });

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const getMediaType = (file) => {
    if (file.type.startsWith('image/')) {
      return 'image';
    } else if (file.type.startsWith('video/')) {
      return 'video';
    } else if (file.type.startsWith('audio/')) {
      return 'audio';
    }
    return null;
  };

  const validateFiles = (files) => {
    const validFiles = [];
    const errors = [];
    
    const acceptedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const acceptedVideoTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-ms-wmv'];
    const acceptedAudioTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/webm'];

    Array.from(files).forEach(file => {
      const mediaType = getMediaType(file);
      
      // Verificar el tipo de archivo
      if (!mediaType) {
        errors.push(`الملف "${file.name}" ليس من نوع وسائط مدعوم`);
        return;
      }
      
      // Verificar tipos específicos por categoría
      if (
        (mediaType === 'image' && !acceptedImageTypes.includes(file.type)) ||
        (mediaType === 'video' && !acceptedVideoTypes.includes(file.type)) ||
        (mediaType === 'audio' && !acceptedAudioTypes.includes(file.type))
      ) {
        errors.push(`الملف "${file.name}" ليس بتنسيق مدعوم`);
        return;
      }

      // Verificar tamaño del archivo (25MB para imágenes, 100MB para videos, 50MB para audio)
      const maxSize = 
        mediaType === 'image' ? 25 * 1024 * 1024 : 
        mediaType === 'video' ? 100 * 1024 * 1024 : 
        50 * 1024 * 1024;
      
      if (file.size > maxSize) {
        const maxSizeMB = maxSize / (1024 * 1024);
        errors.push(`الملف "${file.name}" أكبر من ${maxSizeMB}MB`);
        return;
      }

      validFiles.push({
        file,
        type: mediaType
      });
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

    // Verificar número total de archivos
    if (uploadedMedia.length + files.length > maxFiles) {
      setError(`يمكنك رفع ${maxFiles} ملفات كحد أقصى`);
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
    
    // Iniciar simulación de progreso
    const stopProgress = simulateProgress();

    try {
      const formData = new FormData();
      validFiles.forEach(({ file, type }) => {
        formData.append('media', file);
      });

      // Usar el servicio API para subir los archivos
      const response = await apiService.uploadMedia(formData);
      
      if (response.success) {
        // Finalizar simulación de progreso
        stopProgress();
        setUploadProgress(100);
        
        // Pequeña demora para mostrar la finalización
        setTimeout(() => {
          const newMediaFiles = response.data;
          
          // Actualizar contadores por tipo
          const newCount = {...mediaCount};
          newMediaFiles.forEach(media => {
            if (media.type === 'image') newCount.images++;
            else if (media.type === 'video') newCount.videos++;
            else if (media.type === 'audio') newCount.audio++;
          });
          setMediaCount(newCount);
          
          const updatedMedia = [...uploadedMedia, ...newMediaFiles];
          setUploadedMedia(updatedMedia);
          onMediaUploaded(updatedMedia);
          setUploading(false);
          setUploadProgress(0);
        }, 500);
      }
    } catch (error) {
      console.error('خطأ في رفع الوسائط:', error);
      stopProgress();
      setUploadProgress(0);
      setUploading(false);
      
      if (error.type === 'TIMEOUT_ERROR') {
        setError(`انتهت مهلة الاتصال بالخادم. ${error.details}`);
      } else if (error.type === 'NETWORK_ERROR') {
        setError(`فشل الاتصال بالخادم. ${error.details}`);
      } else {
        setError(error.message || 'حدث خطأ أثناء رفع الوسائط');
      }
    }
  };

  const removeMedia = (index) => {
    const media = uploadedMedia[index];
    const newMediaFiles = [...uploadedMedia];
    newMediaFiles.splice(index, 1);
    
    // Actualizar contadores por tipo
    const newCount = {...mediaCount};
    if (media.type === 'image') newCount.images--;
    else if (media.type === 'video') newCount.videos--;
    else if (media.type === 'audio') newCount.audio--;
    setMediaCount(newCount);
    
    setUploadedMedia(newMediaFiles);
    onMediaUploaded(newMediaFiles);
  };
  
  const clearAllMedia = () => {
    setUploadedMedia([]);
    setMediaCount({ images: 0, videos: 0, audio: 0 });
    onMediaUploaded([]);
  };

  const getMediaIcon = (type) => {
    switch (type) {
      case 'image': return <Image size={16} />;
      case 'video': return <Video size={16} />;
      case 'audio': return <AudioLines size={16} />;
      default: return <File size={16} />;
    }
  };

  const getMediaTypeLabel = (count) => {
    const types = [];
    if (count.images > 0) types.push(`${count.images} صور`);
    if (count.videos > 0) types.push(`${count.videos} فيديو`);
    if (count.audio > 0) types.push(`${count.audio} صوت`);
    
    return types.join(' و ');
  };

  // دالة للتعامل مع الصوت المسجل من مكون AudioRecorder
  const handleRecordedAudio = (audioData) => {
    // audioData هو مصفوفة، لكن في حالتنا ستحتوي على عنصر واحد فقط
    if (audioData && audioData.length > 0) {
      // التحقق من وجود مساحة كافية
      if (uploadedMedia.length + 1 > maxFiles) {
        setError(`يمكنك رفع ${maxFiles} ملفات كحد أقصى`);
        return;
      }

      // تحديث عداد الصوتيات
      const newCount = {...mediaCount};
      newCount.audio++;
      setMediaCount(newCount);
      
      // إضافة الصوت المسجل إلى قائمة الوسائط
      const updatedMedia = [...uploadedMedia, ...audioData];
      setUploadedMedia(updatedMedia);
      onMediaUploaded(updatedMedia);
      
      // إخفاء مسجل الصوت بعد الانتهاء
      setShowRecorder(false);
    }
  };

  // تبديل عرض مسجل الصوت
  const toggleRecorder = () => {
    setShowRecorder(!showRecorder);
  };

  return (
    <div className="media-uploader">
      {apiService.isOfflineMode() && (
        <div className="offline-notice">
          <Info size={16} />
          <span>وضع التصفح بدون اتصال مُفعّل. الوسائط المرفوعة ستكون تجريبية فقط.</span>
        </div>
      )}
      
      {!uploading && (
        <div className="uploader-header">
          <h4 className="uploader-title">إرفاق وسائط (اختياري)</h4>
          {uploadedMedia.length > 0 && (
            <button type="button" onClick={clearAllMedia} className="clear-media-button">
              <X size={14} /> حذف جميع الوسائط
            </button>
          )}
        </div>
      )}
      
      {error && (
        <div className="error-message">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="dismiss-button" aria-label="إغلاق"><X size={14} /></button>
        </div>
      )}
      
      {/* عرض مسجل الصوت عند الحاجة */}
      {showRecorder && (
        <div className="recorder-wrapper">
          <AudioRecorder onAudioUploaded={handleRecordedAudio} />
        </div>
      )}
      
      {uploading ? (
        <div className="uploading-container">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
          </div>
          <div className="uploading-status">
            <Loader size={22} className="spin" />
            <span>جاري رفع الوسائط ({uploadProgress}%)...</span>
          </div>
        </div>
      ) : (
        <div
          className={`dropzone ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
        >
          <div className="dropzone-content">
            <div className="upload-icon">
              <Upload size={28} />
            </div>
            <p className="upload-text">اسحب وأفلت الملفات هنا، أو</p>
            <div className="upload-actions">
              <button 
                type="button" 
                className="upload-button" 
                onClick={() => fileInputRef.current.click()}
              >
                تصفح الملفات
              </button>
              
              {/* زر تسجيل صوت جديد */}
              <button 
                type="button" 
                className="record-audio-button" 
                onClick={toggleRecorder}
                title={showRecorder ? "إغلاق المسجل" : "تسجيل صوت جديد"}
              >
                <Mic size={16} />
                {showRecorder ? "إغلاق المسجل" : "تسجيل صوت"}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileInput}
              accept="image/*, video/*, audio/*"
              style={{ display: 'none' }}
            />
          </div>
        </div>
      )}
      
      {uploadedMedia.length > 0 && (
        <div className="media-preview">
          <div className="media-header">
            <span className="media-count">
              {uploadedMedia.length} وسائط ({getMediaTypeLabel(mediaCount)})
            </span>
          </div>
          <div className="media-files">
            {uploadedMedia.map((media, index) => (
              <div key={index} className="media-item">
                <div className="media-type">
                  {getMediaIcon(media.type)}
                  <span>{media.type === 'image' ? 'صورة' : media.type === 'video' ? 'فيديو' : 'صوت'}</span>
                </div>
                <div className="media-name" title={media.originalName || media.fileName}>
                  {media.originalName || media.fileName || `ملف ${index + 1}`}
                </div>
                <button 
                  type="button" 
                  className="remove-media-button" 
                  onClick={() => removeMedia(index)}
                  title="حذف"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaUploader; 