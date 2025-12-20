import React, { useState, useCallback, useRef, Suspense, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, Stars, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { easing } from 'maath';
import LuxuryTree from './components/LuxuryTree';
import HandController from './components/HandController';
import Overlay from './components/Overlay';
import TutorialOverlay from './components/TutorialOverlay';
import { Effects } from './components/Effects';
import { AppState, PhotoData } from './types';
import { COLORS, TREE_HEIGHT, TREE_BASE_RADIUS, CHAOS_RADIUS } from './constants';

// --- Reliable Photo Component ---
const FocusedPhoto = ({ url }: { url: string }) => {
  // useTexture will suspend the component until the image is fully loaded
  const texture = useTexture(url);
  
  // Calculate Aspect Ratio
  // We keep height fixed at 5 units, and adjust width accordingly
  const FIXED_HEIGHT = 5;
  const aspect = texture.image.width / texture.image.height;
  const width = FIXED_HEIGHT * aspect;
  
  return (
    <group>
        {/* Dynamic Border (Matches Photo Size) */}
        <mesh renderOrder={9999} position={[0, 0, 0]}>
            <planeGeometry args={[width + 0.2, FIXED_HEIGHT + 0.2]} />
            <meshBasicMaterial 
                color={COLORS.GOLD} 
                depthTest={false}
            />
        </mesh>

        {/* The Photo */}
        <mesh renderOrder={10000} position={[0, 0, 0.01]}>
          <planeGeometry args={[width, FIXED_HEIGHT]} />
          <meshBasicMaterial 
            map={texture} 
            transparent={true}
            opacity={1}
            side={THREE.DoubleSide}
            // IMPORTANT: Lower the brightness to prevent Bloom effect from washing out details.
            // Since Bloom threshold is 0.6, values > 0.6 glow. 
            // By multiplying by 0.6, we keep white points just below extreme glow.
            color={[0.6, 0.6, 0.6]} 
            toneMapped={false}
            depthTest={false} 
          />
        </mesh>
    </group>
  );
};

// --- Container for Focus Mode ---
const FocusedOverlay = ({ focusedPhotoId, photos }: { focusedPhotoId: string | null, photos: PhotoData[] }) => {
  const { camera } = useThree();
  
  // Find photo data
  const targetPhoto = useMemo(() => photos.find(p => p.id === focusedPhotoId), [focusedPhotoId, photos]);

  // Force Camera Lock every frame
  useFrame(() => {
    // Hard lock camera to center.
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
  });

  if (!focusedPhotoId || !targetPhoto) return null;

  return (
    <group position={[0, 0, 0]}>
         {/* Background Dimmer/Blocker */}
        <mesh position={[0, 0, -1]} renderOrder={9000}>
            <planeGeometry args={[100, 100]} />
            <meshBasicMaterial color="black" transparent opacity={0.8} depthTest={false} />
        </mesh>

        {/* The Photo & Border (Suspended for aspect ratio calc) */}
        <Suspense fallback={null}>
           <FocusedPhoto url={targetPhoto.url} />
        </Suspense>
    </group>
  );
};

// --- Scene Content Manager ---
const SceneContent = ({ 
  appState, 
  photos, 
  rotationOffsetRef, 
  zoomOffsetRef, 
  focusedPhotoId,
  setFocusedPhotoId,
  focusTriggerTime
}: any) => {
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  
  // Handle Focus Logic
  useEffect(() => {
    if (focusTriggerTime === 0) return;

    // Logic: Toggle Focus
    if (focusedPhotoId) {
        setFocusedPhotoId(null);
    } else if (photos.length > 0 && groupRef.current) {
        // Find closest
        let closestId = null;
        let minDistance = Infinity;
        
        groupRef.current.updateMatrixWorld();
        const cameraWorldPos = camera.position.clone();
        
        photos.forEach((p: PhotoData) => {
            const worldPos = p.position.clone();
            worldPos.applyMatrix4(groupRef.current!.matrixWorld);
            const dist = worldPos.distanceTo(cameraWorldPos);
            if (dist < minDistance) {
                minDistance = dist;
                closestId = p.id;
            }
        });
        
        if (closestId) {
            setFocusedPhotoId(closestId);
        }
    }
  }, [focusTriggerTime]); // Remove other deps to ensure it only runs on timestamp change

  useFrame((state, delta) => {
    // Only animate tree if it exists (not focused)
    if (groupRef.current && !focusedPhotoId) {
        groupRef.current.rotation.y += delta * 0.05; 
        groupRef.current.rotation.y += rotationOffsetRef.current * delta;

        // Standard Zoom
        const targetZ = 20 + zoomOffsetRef.current * 10;
        state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.1);
    }
  });

  return (
    <>
        {!focusedPhotoId && (
            <group ref={groupRef} position={[0, -2, 0]}>
                <LuxuryTree 
                    appState={appState} 
                    photos={photos} 
                    focusedPhotoId={null} 
                    onPhotoClick={(id: string) => setFocusedPhotoId(id)}
                />
            </group>
        )}

        {focusedPhotoId && (
            <FocusedOverlay focusedPhotoId={focusedPhotoId} photos={photos} />
        )}
    </>
  );
};

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.FORMED);
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [showTutorial, setShowTutorial] = useState(true);
  
  const rotationOffsetRef = useRef(0);
  const zoomOffsetRef = useRef(0);
  
  const [focusedPhotoId, setFocusedPhotoId] = useState<string | null>(null);
  const [focusTriggerTime, setFocusTriggerTime] = useState(0);
  const lastTriggerProcessed = useRef(0);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newPhotos: PhotoData[] = Array.from(e.target.files).map((file: File) => {
         const y = (Math.random() * 0.6 + 0.2) * TREE_HEIGHT - TREE_HEIGHT/2 + 2; 
         const r = (TREE_BASE_RADIUS * (1 - (y + TREE_HEIGHT/2 -2)/TREE_HEIGHT)) * 0.9;
         const angle = Math.random() * Math.PI * 2;
         const cr = CHAOS_RADIUS * Math.cbrt(Math.random());
         const cTheta = Math.random() * Math.PI * 2;
         const cPhi = Math.acos(2*Math.random()-1);

         return {
            id: Math.random().toString(36).substr(2, 9),
            url: URL.createObjectURL(file),
            position: new THREE.Vector3(r * Math.cos(angle), y, r * Math.sin(angle)),
            chaosPosition: new THREE.Vector3(
                cr*Math.sin(cPhi)*Math.cos(cTheta), 
                cr*Math.sin(cPhi)*Math.sin(cTheta), 
                cr*Math.cos(cPhi)
            )
         };
      });
      setPhotos(prev => [...prev, ...newPhotos]);
    }
  };

  // Cooldown logic to prevent loop/flashing
  const triggerFocus = useCallback(() => {
     const now = Date.now();
     // 2 second cooldown
     if (now - lastTriggerProcessed.current > 2000) {
        lastTriggerProcessed.current = now;
        setFocusTriggerTime(now);
     }
  }, []);

  return (
    <div className="w-full h-screen bg-[#000502]">
      {showTutorial && <TutorialOverlay onClose={() => setShowTutorial(false)} />}
      
      <HandController 
        setAppState={setAppState} 
        rotationOffsetRef={rotationOffsetRef}
        zoomOffsetRef={zoomOffsetRef}
        triggerFocus={triggerFocus}
      />
      
      <Overlay 
        appState={appState} 
        handlePhotoUpload={handlePhotoUpload} 
      />

      <Canvas dpr={[1, 2]} gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}>
        <PerspectiveCamera makeDefault position={[0, 0, 20]} fov={50} />
        
        <Suspense fallback={null}>
            <Environment preset="city" />
            <ambientLight intensity={0.2} color={COLORS.DEEP_GREEN} />
            <pointLight position={[10, 10, 10]} intensity={1.5} color={COLORS.GOLD} />
            <spotLight position={[-10, 20, -5]} angle={0.3} penumbra={1} intensity={2} color="#ffffff" castShadow />
            
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            
            <SceneContent 
              appState={appState} 
              photos={photos} 
              rotationOffsetRef={rotationOffsetRef}
              zoomOffsetRef={zoomOffsetRef}
              focusedPhotoId={focusedPhotoId}
              setFocusedPhotoId={setFocusedPhotoId}
              focusTriggerTime={focusTriggerTime}
            />
            
            <Effects />
        </Suspense>
        
        <OrbitControls 
          enabled={!focusedPhotoId} 
          enableZoom={false} 
          enablePan={false} 
          minPolarAngle={Math.PI / 2.5} 
          maxPolarAngle={Math.PI / 1.8}
        />
      </Canvas>
    </div>
  );
};

export default App;