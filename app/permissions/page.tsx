'use client';

import { useState, useRef, useEffect } from 'react';
import { Camera, Mic, MapPin, Shield, AlertTriangle, CheckCircle, XCircle, Maximize, Minimize, ZoomIn, ZoomOut, Download, Video, Square } from 'lucide-react';

interface PermissionState {
  granted: boolean;
  denied: boolean;
  loading: boolean;
  error: string | null;
}

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export default function PermissionsPage() {
  const [mounted, setMounted] = useState(false);
  const [cameraPermission, setCameraPermission] = useState<PermissionState>({
    granted: false,
    denied: false,
    loading: false,
    error: null
  });
  
  const [micPermission, setMicPermission] = useState<PermissionState>({
    granted: false,
    denied: false,
    loading: false,
    error: null
  });
  
  const [locationPermission, setLocationPermission] = useState<PermissionState>({
    granted: false,
    denied: false,
    loading: false,
    error: null
  });

  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  
  // New camera features state
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [recordings, setRecordings] = useState<string[]>([]);

  // Ensure component is mounted before rendering interactive elements
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle video stream when it changes
  useEffect(() => {
    if (stream && videoRef.current) {
      const video = videoRef.current;
      video.srcObject = stream;
      
      const handleLoadedMetadata = async () => {
        try {
          await video.play();
          console.log('Video started playing');
        } catch (error) {
          console.error('Failed to play video:', error);
        }
      };
      
      video.addEventListener('loadedmetadata', handleLoadedMetadata);
      
      return () => {
        video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      };
    }
  }, [stream]);

  // Camera access function
  const requestCameraAccess = async () => {
    if (!mounted || typeof window === 'undefined') return;
    
    setCameraPermission(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported by this browser');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1920, max: 4096 },
          height: { ideal: 1080, max: 2160 },
          facingMode: 'user' // Front camera
        },
        audio: true // Enable audio for recording
      });
      
      console.log('Camera stream obtained:', mediaStream);
      console.log('Video tracks:', mediaStream.getVideoTracks());
      
      setStream(mediaStream);
      
      // Set video source and ensure it plays
      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = mediaStream;
        
        // Force video to load and play
        video.onloadedmetadata = async () => {
          console.log('Video metadata loaded');
          try {
            await video.play();
            console.log('Video playing successfully');
          } catch (playError) {
            console.error('Video play error:', playError);
          }
        };
        
        // Additional event listeners for debugging
        video.oncanplay = () => console.log('Video can play');
        video.onplaying = () => console.log('Video is playing');
        video.onerror = (e) => console.error('Video error:', e);
        
        // Force load the video
        video.load();
      }
      
      setCameraPermission({
        granted: true,
        denied: false,
        loading: false,
        error: null
      });
    } catch (error) {
      console.error('Camera error:', error);
      setCameraPermission({
        granted: false,
        denied: true,
        loading: false,
        error: error instanceof Error ? error.message : 'Camera access denied'
      });
    }
  };

  // Microphone access function
  const requestMicrophoneAccess = async () => {
    if (!mounted || typeof window === 'undefined') return;
    
    setMicPermission(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone not supported by this browser');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        audio: true,
        video: false 
      });
      
      setMicPermission({
        granted: true,
        denied: false,
        loading: false,
        error: null
      });
      
      // Stop the stream immediately as we just wanted to test permission
      mediaStream.getTracks().forEach(track => track.stop());
    } catch (error) {
      setMicPermission({
        granted: false,
        denied: true,
        loading: false,
        error: error instanceof Error ? error.message : 'Microphone access denied'
      });
    }
  };

  // Location access function
  const requestLocationAccess = () => {
    if (!mounted || typeof window === 'undefined') return;
    
    setLocationPermission(prev => ({ ...prev, loading: true, error: null }));
    
    if (!navigator.geolocation) {
      setLocationPermission({
        granted: false,
        denied: true,
        loading: false,
        error: 'Geolocation is not supported by this browser'
      });
      return;
    }

    // Try with less strict settings first
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setLocationData({ latitude, longitude, accuracy });
        setLocationPermission({
          granted: true,
          denied: false,
          loading: false,
          error: null
        });
      },
      (error) => {
        let errorMessage = 'Location access failed';
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied by user';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out. Trying with lower accuracy...';
            // Try again with lower accuracy settings
            navigator.geolocation.getCurrentPosition(
              (position) => {
                const { latitude, longitude, accuracy } = position.coords;
                setLocationData({ latitude, longitude, accuracy });
                setLocationPermission({
                  granted: true,
                  denied: false,
                  loading: false,
                  error: null
                });
              },
              (fallbackError) => {
                setLocationPermission({
                  granted: false,
                  denied: true,
                  loading: false,
                  error: 'Location access failed after retry'
                });
              },
              {
                enableHighAccuracy: false,
                timeout: 30000,
                maximumAge: 300000 // 5 minutes
              }
            );
            return;
        }
        setLocationPermission({
          granted: false,
          denied: true,
          loading: false,
          error: errorMessage
        });
      },
      {
        enableHighAccuracy: false, // Start with lower accuracy for faster response
        timeout: 15000, // Increased timeout
        maximumAge: 60000 // Accept cached position up to 1 minute old
      }
    );
  };

  // Stop camera function
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraPermission(prev => ({ ...prev, granted: false }));
  };

  // Take photo function
  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      if (context) {
        context.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/png');
        setPhotos(prev => [...prev, imageData]);
        
        // Auto download the photo
        const link = document.createElement('a');
        link.download = `photo-${Date.now()}.png`;
        link.href = imageData;
        link.click();
      }
    }
  };

  // Start recording function
  const startRecording = () => {
    if (stream && !isRecording) {
      try {
        const recorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp9'
        });
        
        const chunks: Blob[] = [];
        
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            chunks.push(event.data);
          }
        };
        
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          setRecordings(prev => [...prev, url]);
          
          // Auto download the recording
          const link = document.createElement('a');
          link.download = `recording-${Date.now()}.webm`;
          link.href = url;
          link.click();
        };
        
        recorder.start();
        setMediaRecorder(recorder);
        setIsRecording(true);
        setRecordedChunks(chunks);
      } catch (error) {
        console.error('Recording failed:', error);
      }
    }
  };

  // Stop recording function
  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      videoRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Handle fullscreen change
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Zoom functions
  const zoomIn = () => {
    setZoom(prev => Math.min(prev + 0.5, 5));
  };

  const zoomOut = () => {
    setZoom(prev => Math.max(prev - 0.5, 1));
  };

  // Switch camera (front/back)
  const switchCamera = async () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      const currentFacingMode = videoTrack.getSettings().facingMode;
      const newFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
      
      try {
        stream.getTracks().forEach(track => track.stop());
        
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920, max: 4096 },
            height: { ideal: 1080, max: 2160 },
            facingMode: newFacingMode
          },
          audio: true
        });
        
        setStream(newStream);
        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
        }
      } catch (error) {
        console.error('Failed to switch camera:', error);
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (mediaRecorder && isRecording) {
        mediaRecorder.stop();
      }
    };
  }, [stream, mediaRecorder, isRecording]);

  const getStatusIcon = (permission: PermissionState) => {
    if (permission.loading) return <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />;
    if (permission.granted) return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (permission.denied) return <XCircle className="w-5 h-5 text-red-500" />;
    return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
  };

  // Show loading state during hydration
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <Shield className="w-16 h-16 text-blue-600 mx-auto mb-4" />
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Device Permissions</h1>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <Shield className="w-16 h-16 text-blue-600 mx-auto mb-4" />
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Device Permissions</h1>
          <p className="text-gray-600">Grant access to your camera, microphone, and location</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Camera Permission Card */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Camera className="w-8 h-8 text-blue-600" />
                <h3 className="text-xl font-semibold text-gray-800">Camera</h3>
              </div>
              {getStatusIcon(cameraPermission)}
            </div>
            
            <p className="text-gray-600 mb-4">Access your camera to take photos and videos</p>
            
            <div className="space-y-2">
              {!cameraPermission.granted ? (
                <button
                  onClick={requestCameraAccess}
                  disabled={cameraPermission.loading || !mounted}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                  {cameraPermission.loading ? 'Requesting...' : 'Enable Camera'}
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={takePhoto}
                    disabled={!mounted}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Take Photo</span>
                  </button>
                  
                  {!isRecording ? (
                    <button
                      onClick={startRecording}
                      disabled={!mounted}
                      className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
                    >
                      <Video className="w-4 h-4" />
                      <span>Start Recording</span>
                    </button>
                  ) : (
                    <button
                      onClick={stopRecording}
                      disabled={!mounted}
                      className="w-full bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2 animate-pulse"
                    >
                      <Square className="w-4 h-4" />
                      <span>Stop Recording</span>
                    </button>
                  )}
                  
                  <button
                    onClick={switchCamera}
                    disabled={!mounted}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                  >
                    Switch Camera
                  </button>
                  
                  <button
                    onClick={() => {
                      stopCamera();
                      setTimeout(requestCameraAccess, 500);
                    }}
                    disabled={!mounted}
                    className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-400 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                  >
                    Refresh Camera
                  </button>
                  <button
                    onClick={stopCamera}
                    disabled={!mounted}
                    className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                  >
                    Stop Camera
                  </button>
                </div>
              )}
            </div>
            
            {cameraPermission.error && (
              <p className="text-red-500 text-sm mt-2">{cameraPermission.error}</p>
            )}
          </div>

          {/* Microphone Permission Card */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Mic className="w-8 h-8 text-green-600" />
                <h3 className="text-xl font-semibold text-gray-800">Microphone</h3>
              </div>
              {getStatusIcon(micPermission)}
            </div>
            
            <p className="text-gray-600 mb-4">Access your microphone for audio recording</p>
            
            <button
              onClick={requestMicrophoneAccess}
              disabled={micPermission.loading || !mounted}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              {micPermission.loading ? 'Requesting...' : 'Enable Microphone'}
            </button>
            
            {micPermission.error && (
              <p className="text-red-500 text-sm mt-2">{micPermission.error}</p>
            )}
          </div>

          {/* Location Permission Card */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <MapPin className="w-8 h-8 text-purple-600" />
                <h3 className="text-xl font-semibold text-gray-800">Location</h3>
              </div>
              {getStatusIcon(locationPermission)}
            </div>
            
            <p className="text-gray-600 mb-4">Access your location for location-based services</p>
            
            <button
              onClick={requestLocationAccess}
              disabled={locationPermission.loading || !mounted}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              {locationPermission.loading ? 'Getting Location...' : 'Get Location'}
            </button>
            
            {locationPermission.loading && (
              <div className="mt-2 p-2 bg-blue-50 rounded text-sm text-blue-700">
                <p>📍 Requesting your location...</p>
                <p className="text-xs mt-1">This may take a few seconds. Please allow location access when prompted.</p>
              </div>
            )}
            
            {locationPermission.error && (
              <p className="text-red-500 text-sm mt-2">{locationPermission.error}</p>
            )}
            
            {locationData && (
              <div className="mt-3 p-4 bg-gray-50 rounded-lg border">
                <p className="text-sm text-gray-600 mb-2">
                  <strong>Latitude:</strong> {locationData.latitude.toFixed(6)}<br />
                  <strong>Longitude:</strong> {locationData.longitude.toFixed(6)}<br />
                  <strong>Accuracy:</strong> ±{Math.round(locationData.accuracy)}m
                </p>
                <a
                  href={`https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  <MapPin className="w-4 h-4" />
                  <span>View on Google Maps</span>
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Camera Preview */}
        {cameraPermission.granted && (
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Camera className="w-6 h-6 text-blue-600" />
                <span>Camera Preview</span>
                {isRecording && (
                  <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full animate-pulse">
                    REC
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-500">
                Zoom: {zoom}x
              </div>
            </h3>
            
            <div className="flex flex-col items-center space-y-4">
              <div className="relative bg-black rounded-lg overflow-hidden group">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  controls={false}
                  className="w-full max-w-4xl rounded-lg cursor-pointer"
                  style={{ 
                    minHeight: '300px',
                    maxHeight: '80vh',
                    backgroundColor: '#000',
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center'
                  }}
                  onClick={toggleFullscreen}
                />
                
                {/* Camera Controls Overlay */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex space-x-4">
                    <button
                      onClick={toggleFullscreen}
                      className="bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition-all"
                      title="Toggle Fullscreen"
                    >
                      {isFullscreen ? <Minimize className="w-6 h-6" /> : <Maximize className="w-6 h-6" />}
                    </button>
                    
                    <button
                      onClick={zoomIn}
                      disabled={zoom >= 5}
                      className="bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition-all disabled:opacity-50"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-6 h-6" />
                    </button>
                    
                    <button
                      onClick={zoomOut}
                      disabled={zoom <= 1}
                      className="bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition-all disabled:opacity-50"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-6 h-6" />
                    </button>
                  </div>
                </div>
                
                {/* Live indicator */}
                {stream && (
                  <div className="absolute top-4 left-4 bg-red-500 text-white text-xs px-3 py-1 rounded-full flex items-center space-x-1">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                    <span>LIVE</span>
                  </div>
                )}
                
                {/* Recording timer */}
                {isRecording && (
                  <div className="absolute top-4 right-4 bg-black bg-opacity-70 text-white text-sm px-3 py-1 rounded-full">
                    Recording...
                  </div>
                )}
              </div>
              
              {/* Camera Action Buttons */}
              <div className="flex flex-wrap gap-3 justify-center">
                <button
                  onClick={takePhoto}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-full transition-colors flex items-center space-x-2 shadow-lg"
                >
                  <Camera className="w-5 h-5" />
                  <span>Take Photo</span>
                </button>
                
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    className="bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-6 rounded-full transition-colors flex items-center space-x-2 shadow-lg"
                  >
                    <Video className="w-5 h-5" />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 px-6 rounded-full transition-colors flex items-center space-x-2 shadow-lg animate-pulse"
                  >
                    <Square className="w-5 h-5" />
                    <span>Stop Recording</span>
                  </button>
                )}
                
                <button
                  onClick={switchCamera}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-6 rounded-full transition-colors shadow-lg"
                >
                  Switch Camera
                </button>
              </div>
              
              {/* Zoom Controls */}
              <div className="flex items-center space-x-4 bg-gray-100 rounded-full px-4 py-2">
                <button
                  onClick={zoomOut}
                  disabled={zoom <= 1}
                  className="p-2 rounded-full hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium min-w-[60px] text-center">
                    {zoom.toFixed(1)}x
                  </span>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="0.1"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-32"
                  />
                </div>
                
                <button
                  onClick={zoomIn}
                  disabled={zoom >= 5}
                  className="p-2 rounded-full hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
              
              <canvas ref={canvasRef} className="hidden" />
              
              <p className="text-sm text-gray-600 text-center max-w-md">
                Click the video to toggle fullscreen. Use zoom controls or hover over the video for camera controls.
              </p>
            </div>
          </div>
        )}

        {/* Photos Gallery */}
        {photos.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mt-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center space-x-2">
              <Camera className="w-6 h-6 text-green-600" />
              <span>Captured Photos ({photos.length})</span>
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {photos.map((photo, index) => (
                <div key={index} className="relative group">
                  <img
                    src={photo}
                    alt={`Photo ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg shadow-md"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <a
                      href={photo}
                      download={`photo-${index + 1}.png`}
                      className="bg-white text-gray-800 p-2 rounded-full hover:bg-gray-100 transition-colors"
                      title="Download Photo"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recordings Gallery */}
        {recordings.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mt-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center space-x-2">
              <Video className="w-6 h-6 text-red-600" />
              <span>Recorded Videos ({recordings.length})</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recordings.map((recording, index) => (
                <div key={index} className="relative">
                  <video
                    src={recording}
                    controls
                    className="w-full h-48 object-cover rounded-lg shadow-md"
                  />
                  <a
                    href={recording}
                    download={`recording-${index + 1}.webm`}
                    className="absolute top-2 right-2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-colors"
                    title="Download Recording"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}