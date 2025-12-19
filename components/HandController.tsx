import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';
import { AppState } from '../types';

interface HandControllerProps {
  setAppState: (state: AppState) => void;
  setRotationOffset: (offset: number) => void;
  setZoomOffset: (offset: number) => void;
  triggerFocus: () => void;
}

const HandController: React.FC<HandControllerProps> = ({ 
  setAppState, 
  setRotationOffset, 
  setZoomOffset,
  triggerFocus 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const pinchCountRef = useRef(0);
  const lastPinchTimeRef = useRef(0);
  const isPinchingRef = useRef(false);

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
                drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: "#00FF00", lineWidth: 2 });
                drawingUtils.drawLandmarks(landmarks, { color: "#FF0000", lineWidth: 1, radius: 2 });

                // Logic
                const thumbTip = landmarks[4];
                const indexTip = landmarks[8];
                const middleTip = landmarks[12];
                const ringTip = landmarks[16];
                const pinkyTip = landmarks[20];
                const wrist = landmarks[0];

                // 1. Detect Pinch (Thumb to Index)
                const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
                const isPinching = pinchDist < 0.05;

                // Double Pinch Logic
                if (isPinching && !isPinchingRef.current) {
                  const now = Date.now();
                  if (now - lastPinchTimeRef.current < 400) {
                    triggerFocus();
                    pinchCountRef.current = 0;
                  } else {
                    pinchCountRef.current = 1;
                  }
                  lastPinchTimeRef.current = now;
                }
                isPinchingRef.current = isPinching;

                // 2. Detect Fist vs Spread
                const tips = [indexTip, middleTip, ringTip, pinkyTip];
                let avgDist = 0;
                tips.forEach(tip => {
                  avgDist += Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
                });
                avgDist /= 4;

                if (avgDist < 0.25) {
                  setAppState(AppState.FORMED); // Fist -> Form Tree
                } else if (avgDist > 0.45) {
                   setAppState(AppState.CHAOS); // Spread -> Chaos
                }

                // 3. Navigation
                const centerX = 0.5;
                const centerY = 0.5;
                
                if (isPinching) {
                   const dx = (thumbTip.x - centerX) * 5; 
                   const dy = (thumbTip.y - centerY) * 5;
                   setRotationOffset(dx);
                   setZoomOffset(dy);
                }
              }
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
  }, [loaded, setAppState, setRotationOffset, setZoomOffset, triggerFocus]);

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
      </div>
      <div className="text-[10px] text-emerald-400 font-mono mt-1 text-center">
        HAND TRACKING ACTIVE
      </div>
    </div>
  );
};

export default HandController;