import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, Save, Trash2, AlertCircle, Loader } from 'lucide-react';
import RecordRTC from 'recordrtc';
import apiService from '../services/apiService';
import './AudioRecorder.css';

const AudioRecorder = ({ onAudioUploaded }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [microphoneAccess, setMicrophoneAccess] = useState(false);
  const [debugInfo, setDebugInfo] = useState('');
  
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const audioRef = useRef(null);
  
  useEffect(() => {
    checkMicrophonePermission();
    return () => {
      cleanupRecording();
    };
  }, []);
  
  const checkMicrophonePermission = async () => {
    try {
      setDebugInfo("جاري التحقق من إذن الميكروفون...");
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      
      console.log("تم العثور على إذن الميكروفون");
      setMicrophoneAccess(true);
      
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length > 0) {
        setDebugInfo(`تم الوصول للميكروفون: ${audioTracks[0].label}`);
      }
      
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      console.error("خطأ في الوصول للميكروفون:", err);
      setMicrophoneAccess(false);
      setDebugInfo(`خطأ في الوصول للميكروفون: ${err.message}`);
      setError("يرجى السماح بالوصول إلى الميكروفون للتمكن من التسجيل");
    }
  };
  
  const startRecording = async () => {
    try {
      setError(null);
      setDebugInfo("جاري بدء التسجيل...");
      
      setAudioBlob(null);
      setAudioUrl('');
      setRecordingTime(0);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      recorderRef.current = new RecordRTC(stream, {
        type: 'audio',
        mimeType: 'audio/wav',
        recorderType: RecordRTC.StereoAudioRecorder,
        numberOfAudioChannels: 1,
        desiredSampRate: 16000,
      });
      
      recorderRef.current.startRecording();
      
      setIsRecording(true);
      setIsPaused(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
    } catch (err) {
      console.error("خطأ في بدء التسجيل:", err);
      setDebugInfo(`خطأ في بدء التسجيل: ${err.message}`);
      setError(`تعذر بدء التسجيل: ${err.message}`);
      cleanupRecording();
    }
  };
  
  const stopRecording = async () => {
    try {
      if (!recorderRef.current || !isRecording) return;
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      return new Promise((resolve) => {
        recorderRef.current.stopRecording(() => {
          const blob = recorderRef.current.getBlob();
          const url = URL.createObjectURL(blob);
          
          setAudioBlob(blob);
          setAudioUrl(url);
          setIsRecording(false);
          setIsPaused(false);
          
          cleanupRecording();
          resolve();
        });
      });
    } catch (err) {
      console.error("خطأ في إيقاف التسجيل:", err);
      setDebugInfo(`خطأ في إيقاف التسجيل: ${err.message}`);
      setError(`تعذر إيقاف التسجيل: ${err.message}`);
      cleanupRecording();
    }
  };
  
  const cleanupRecording = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (recorderRef.current) {
      recorderRef.current = null;
    }
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  };
  
  const togglePlayback = () => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };
  
  const deleteRecording = () => {
    setAudioBlob(null);
    setAudioUrl('');
    setRecordingTime(0);
    if (audioRef.current) {
      audioRef.current.src = '';
    }
  };
  
  const uploadRecording = async () => {
    if (!audioBlob) return;
    
    setIsUploading(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.wav');
      
      const response = await apiService.uploadAudio(formData);
      
      if (response.success) {
        onAudioUploaded(response.data);
        deleteRecording();
      } else {
        throw new Error(response.message || 'فشل في رفع الملف الصوتي');
      }
    } catch (err) {
      console.error("خطأ في رفع التسجيل:", err);
      setError(`فشل في رفع التسجيل: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };
  
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    seconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };
  
  return (
    <div className="audio-recorder">
      {error && (
        <div className="error-message">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      
      <div className="controls">
        {!isRecording && !audioUrl && (
          <button 
            onClick={startRecording}
            disabled={!microphoneAccess || isUploading}
            className="record-button"
          >
            <Mic size={24} />
            بدء التسجيل
          </button>
        )}
        
        {isRecording && (
          <button onClick={stopRecording} className="stop-button">
            <Square size={24} />
            إيقاف
          </button>
        )}
        
        {audioUrl && (
          <>
            <audio ref={audioRef} src={audioUrl} onEnded={() => setIsPlaying(false)} />
            
            <button onClick={togglePlayback} className="playback-button">
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </button>
            
            <button 
              onClick={uploadRecording} 
              disabled={isUploading}
              className="upload-button"
            >
              {isUploading ? <Loader size={24} className="spinner" /> : <Save size={24} />}
              {isUploading ? 'جاري الرفع...' : 'حفظ'}
            </button>
            
            <button onClick={deleteRecording} className="delete-button">
              <Trash2 size={24} />
              حذف
            </button>
          </>
        )}
      </div>
      
      {isRecording && (
        <div className="recording-time">
          {formatTime(recordingTime)}
        </div>
      )}
      
      <div className="debug-info">
        {debugInfo}
      </div>
    </div>
  );
};

export default AudioRecorder; 