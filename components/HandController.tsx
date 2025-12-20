import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';
import { AppState } from '../types';

interface HandControllerProps {
  setAppState: (state: AppState) => void;
  rotationOffsetRef: React.MutableRefObject<number>;
  zoomOffsetRef: React.MutableRefObject<number>;
  triggerFocus: () => void;
}

const HandController: React.FC<HandControllerProps> = ({ 
  setAppState, 
  rotationOffsetRef, 
  zoomOffsetRef,
  triggerFocus 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const lastVideoTimeRef = useRef(-1);
  
  // Gesture State
  const lastPinchStartRef = useRef(0);
  const isPinchingRef = useRef(false);
  
  // Debug State for feedback
  const [debugMsg, setDebugMsg] = useState("");

  useEffect(() => {
    const init = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );
        
        landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });

        // Setup Camera
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 320, height: 240, facingMode: 'user' } 
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.addEventListener('loadeddata', () => setLoaded(true));
          }
        }
      } catch (err) {
        console.error("MediaPipe Init Error:", err);
      }
    };
    init();
  }, []);

  useEffect(() => {
    let animationFrameId: number;

    const renderLoop = () => {
      if (loaded && videoRef.current && landmarkerRef.current && canvasRef.current) {
        if (videoRef.current.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = videoRef.current.currentTime;
          
          const startTimeMs = performance.now();
          const results = landmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

          const canvasCtx = canvasRef.current.getContext('2d');
          
          if (canvasCtx) {
            canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            const drawingUtils = new DrawingUtils(canvasCtx);

            if (results.landmarks && results.landmarks.length > 0) {
              for (const landmarks of results.landmarks) {
                drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: "#00FF00", lineWidth: 1 });
                drawingUtils.drawLandmarks(landmarks, { color: "#FF0000", lineWidth: 1, radius: 2 });

                const wrist = landmarks[0];
                const thumbTip = landmarks[4];
                const indexMCP = landmarks[5];
                const indexTip = landmarks[8];
                const middleTip = landmarks[12];
                const ringTip = landmarks[16];
                const pinkyTip = landmarks[20];

                // 1. Pinch Detection (Relative)
                const handScale = Math.hypot(indexMCP.x - wrist.x, indexMCP.y - wrist.y);
                const tipDistance = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
                const pinchRatio = tipDistance / (handScale || 1);

                // Hysteresis
                let isPinching = isPinchingRef.current;
                if (isPinching) {
                    if (pinchRatio > 0.5) isPinching = false;
                } else {
                    if (pinchRatio < 0.25) isPinching = true;
                }

                if (isPinching) {
                    canvasCtx.beginPath();
                    canvasCtx.moveTo(thumbTip.x * canvasRef.current.width, thumbTip.y * canvasRef.current.height);
                    canvasCtx.lineTo(indexTip.x * canvasRef.current.width, indexTip.y * canvasRef.current.height);
                    canvasCtx.strokeStyle = "#FFFF00";
                    canvasCtx.lineWidth = 4;
                    canvasCtx.stroke();
                }

                // 2. Double Pinch (Rising Edge)
                if (isPinching && !isPinchingRef.current) {
                  const now = Date.now();
                  const timeSinceLast = now - lastPinchStartRef.current;
                  
                  // Allow slightly wider window: 100ms - 800ms
                  if (timeSinceLast > 100 && timeSinceLast < 800) {
                    triggerFocus();
                    setDebugMsg("DOUBLE PINCH!");
                    setTimeout(() => setDebugMsg(""), 1000);
                    lastPinchStartRef.current = 0; 
                  } else {
                    lastPinchStartRef.current = now;
                  }
                }
                isPinchingRef.current = isPinching;

                // 3. Fist vs Spread
                const tips = [indexTip, middleTip, ringTip, pinkyTip];
                let avgDistFromWrist = 0;
                tips.forEach(tip => {
                  avgDistFromWrist += Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
                });
                avgDistFromWrist /= 4;
                const spreadRatio = avgDistFromWrist / handScale;

                if (spreadRatio < 0.9) { 
                  setAppState(AppState.FORMED); 
                } else if (spreadRatio > 1.8) {
                   setAppState(AppState.CHAOS);
                }

                // 4. Navigation (Direct Ref update)
                if (isPinching) {
                   const centerX = 0.5;
                   const centerY = 0.5;
                   const dx = (thumbTip.x - centerX) * 5; 
                   const dy = (thumbTip.y - centerY) * 5;
                   // Update Refs directly - No Re-render!
                   rotationOffsetRef.current = dx;
                   zoomOffsetRef.current = dy;
                } else {
                    // Decay or reset? Let's just hold current or zero?
                    // Usually we want it to stop rotating if hand released?
                    // Let's damp it to zero gradually in the main loop, or set to 0 here?
                    // Setting to 0 here is immediate stop.
                    rotationOffsetRef.current = 0;
                    zoomOffsetRef.current = 0;
                }
              }
            } else {
                // No hands found
                rotationOffsetRef.current = 0;
                zoomOffsetRef.current = 0;
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [loaded, setAppState, triggerFocus, rotationOffsetRef, zoomOffsetRef]);

  return (
    <div className="fixed bottom-[55px] left-4 z-50 pointer-events-none opacity-80 hand-tracker-container">
      <div className="relative border border-emerald-500/30 bg-black/50 rounded-lg overflow-hidden w-[160px] h-[120px]">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          className="absolute top-0 left-0 w-full h-full object-cover opacity-50 transform scale-x-[-1]"
        />
        <canvas 
          ref={canvasRef}
          width={160}
          height={120}
          className="absolute top-0 left-0 w-full h-full transform scale-x-[-1]"
        />
        {debugMsg && (
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-yellow-400 font-bold bg-black/50 px-2">{debugMsg}</span>
            </div>
        )}
      </div>
      <div className="text-[10px] text-emerald-400 font-mono mt-1 text-center">
        HAND TRACKING ACTIVE
      </div>
    </div>
  );
};

export default HandController;