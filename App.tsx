import React, { useState, useCallback, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, Stars } from '@react-three/drei';
import * as THREE from 'three';
import LuxuryTree from './components/LuxuryTree';
import HandController from './components/HandController';
import Overlay from './components/Overlay';
import { Effects } from './components/Effects';
import { AppState, PhotoData } from './types';
import { COLORS, TREE_HEIGHT, TREE_BASE_RADIUS, CHAOS_RADIUS } from './constants';

const SceneContent = ({ 
  appState, 
  photos, 
  rotationOffset, 
  zoomOffset, 
  focusedPhotoId,
  setFocusedPhotoId
}: any) => {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((state, delta) => {
    if (groupRef.current) {
        // Slow continuous rotation
        groupRef.current.rotation.y += delta * 0.05; 
        // Add hand interaction offset
        groupRef.current.rotation.y += rotationOffset * delta;
    }
    
    // Zoom control
    const targetZ = 18 + zoomOffset * 5;
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.1);
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <group ref={groupRef} position={[0, -2, 0]}>
       <LuxuryTree 
         appState={appState} 
         photos={photos} 
         focusedPhotoId={focusedPhotoId} 
         onPhotoClick={(id: string) => setFocusedPhotoId(id === focusedPhotoId ? null : id)}
       />
    </group>
  );
};

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.FORMED);
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [rotationOffset, setRotationOffset] = useState(0);
  const [zoomOffset, setZoomOffset] = useState(0);
  const [focusedPhotoId, setFocusedPhotoId] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newPhotos: PhotoData[] = Array.from(e.target.files).map((file: File) => {
         const u = Math.random();
         const v = Math.random();
         // Random position on tree surface (approx)
         const y = (Math.random() * 0.6 + 0.2) * TREE_HEIGHT - TREE_HEIGHT/2 + 2; // Mid section
         const r = (TREE_BASE_RADIUS * (1 - (y + TREE_HEIGHT/2 -2)/TREE_HEIGHT)) * 0.9;
         const angle = Math.random() * Math.PI * 2;
         
         // Chaos pos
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

  const triggerFocus = useCallback(() => {
     // Find closest photo to camera or just cycle? 
     // For simplicity, focus the first one or toggle off
     if (photos.length > 0) {
        if (focusedPhotoId) setFocusedPhotoId(null);
        else setFocusedPhotoId(photos[0].id);
     }
  }, [photos, focusedPhotoId]);

  return (
    <div className="w-full h-screen bg-[#000502]">
      <HandController 
        setAppState={setAppState} 
        setRotationOffset={setRotationOffset}
        setZoomOffset={setZoomOffset}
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
              rotationOffset={rotationOffset}
              zoomOffset={zoomOffset}
              focusedPhotoId={focusedPhotoId}
              setFocusedPhotoId={setFocusedPhotoId}
            />
            
            <Effects />
        </Suspense>
        
        <OrbitControls 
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