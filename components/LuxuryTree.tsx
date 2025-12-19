import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Instance, Instances, PointMaterial, Float } from '@react-three/drei';
import * as THREE from 'three';
import { easing } from 'maath';
import { 
  LEAF_COUNT, 
  TRUNK_COUNT, 
  generateLeafPositions, 
  generateTrunkPositions, 
  COLORS, 
  TREE_HEIGHT,
  CHAOS_RADIUS,
  TREE_BASE_RADIUS
} from '../constants';
import { AppState, PhotoData } from '../types';

interface LuxuryTreeProps {
  appState: AppState;
  photos: PhotoData[];
  focusedPhotoId: string | null;
  onPhotoClick: (id: string) => void;
}

const LeafParticles: React.FC<{ appState: AppState }> = ({ appState }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  const { positions, chaosPositions, colors } = useMemo(() => generateLeafPositions(LEAF_COUNT), []);
  
  // Buffers for animation
  const currentPositions = useMemo(() => new Float32Array(positions), [positions]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;

    const target = appState === AppState.FORMED ? positions : chaosPositions;
    const dampSpeed = 1.5;

    for (let i = 0; i < LEAF_COUNT; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      // Smooth damp
      currentPositions[ix] = THREE.MathUtils.damp(currentPositions[ix], target[ix], dampSpeed, delta);
      currentPositions[iy] = THREE.MathUtils.damp(currentPositions[iy], target[iy], dampSpeed, delta);
      currentPositions[iz] = THREE.MathUtils.damp(currentPositions[iz], target[iz], dampSpeed, delta);
    }
    
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={LEAF_COUNT}
          array={currentPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={LEAF_COUNT}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      {/* Luxury glitter shader feel with PointMaterial */}
      <PointMaterial
        transparent
        vertexColors
        size={0.12}
        sizeAttenuation={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

const TrunkParticles: React.FC<{ appState: AppState }> = ({ appState }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const { positions, chaosPositions } = useMemo(() => generateTrunkPositions(TRUNK_COUNT), []);
  const currentPositions = useMemo(() => new Float32Array(positions), [positions]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const target = appState === AppState.FORMED ? positions : chaosPositions;
    for (let i = 0; i < TRUNK_COUNT; i++) {
        const idx = i * 3;
        currentPositions[idx] = THREE.MathUtils.damp(currentPositions[idx], target[idx], 2, delta);
        currentPositions[idx+1] = THREE.MathUtils.damp(currentPositions[idx+1], target[idx+1], 2, delta);
        currentPositions[idx+2] = THREE.MathUtils.damp(currentPositions[idx+2], target[idx+2], 2, delta);
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={TRUNK_COUNT}
          array={currentPositions}
          itemSize={3}
        />
      </bufferGeometry>
      <PointMaterial color={COLORS.TRUNK} size={0.15} sizeAttenuation transparent opacity={0.8} />
    </points>
  );
};

const Ornaments: React.FC<{ appState: AppState }> = ({ appState }) => {
    // Generate static ornaments
    const count = 150;
    const data = useMemo(() => {
        const arr = [];
        for(let i=0; i<count; i++) {
            const yPercent = 0.1 + Math.random() * 0.8;
            const y = yPercent * TREE_HEIGHT - (TREE_HEIGHT/2) + 2;
            const r = (TREE_BASE_RADIUS * (1 - yPercent)) * (0.8 + Math.random()*0.2); // On surface
            const angle = Math.random() * Math.PI * 2;
            
            const chaosTheta = Math.random() * Math.PI * 2;
            const chaosPhi = Math.acos(2 * Math.random() - 1);
            const chaosR = CHAOS_RADIUS * Math.cbrt(Math.random());

            arr.push({
                treePos: new THREE.Vector3(r * Math.cos(angle), y, r * Math.sin(angle)),
                chaosPos: new THREE.Vector3(
                    chaosR * Math.sin(chaosPhi) * Math.cos(chaosTheta),
                    chaosR * Math.sin(chaosPhi) * Math.sin(chaosTheta),
                    chaosR * Math.cos(chaosPhi)
                ),
                color: Math.random() > 0.5 ? COLORS.DEEP_RED : COLORS.GOLD,
                scale: 0.2 + Math.random() * 0.3
            });
        }
        return arr;
    }, []);

    const dummy = new THREE.Object3D();
    const instancedRef = useRef<THREE.InstancedMesh>(null);

    useFrame((state, delta) => {
        if(!instancedRef.current) return;
        data.forEach((d, i) => {
            const target = appState === AppState.FORMED ? d.treePos : d.chaosPos;
            
            // Interpolate visually using a temp vector is hard in a loop without state
            // Simplified: we will just lerp the dummy object position
            // To do this properly in react-three-fiber for instances without updating geometry every frame is tricky
            // We use the matrix update.
            
            // Recover current position from matrix? Too expensive.
            // Let's just calculate current based on time for simplicity, or maintain a ref array.
            // For high fidelity, we'll re-calculate 'current' interpolation factor.
            
            // HACK: Since we can't store state easily per instance in this loop without refs, 
            // we will assume the transition is driven by a global 't' if we had one.
            // Instead, we will use a small trick: move the objects towards target.
            
            // Actually, for smoothness, let's just use the target directly but use 'Float' for movement?
            // No, we need the morph. 
            // Let's use a ref for positions.
        });
    });

    // Re-implementing with individual meshes for ornaments might be slower but allows easier animation 
    // given the complexity of the "Morph". 
    // Since count is 150, standard Meshes are fine!
    return (
        <group>
            {data.map((d, i) => (
                <OrnamentItem key={i} data={d} appState={appState} />
            ))}
        </group>
    );
};

const OrnamentItem: React.FC<{ data: any, appState: AppState }> = ({ data, appState }) => {
    const ref = useRef<THREE.Mesh>(null);
    const [pos] = useState(() => new THREE.Vector3().copy(data.chaosPos));
    
    useFrame((state, delta) => {
        if(!ref.current) return;
        const target = appState === AppState.FORMED ? data.treePos : data.chaosPos;
        easing.damp3(ref.current.position, target, 0.8, delta);
        ref.current.rotation.y += delta * 0.5;
    });

    return (
        <mesh ref={ref} scale={[data.scale, data.scale, data.scale]}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshPhysicalMaterial 
                color={data.color} 
                metalness={0.9} 
                roughness={0.1} 
                clearcoat={1} 
                emissive={data.color}
                emissiveIntensity={0.2}
            />
        </mesh>
    );
};

const UserPhotos: React.FC<{ 
    photos: PhotoData[], 
    appState: AppState, 
    focusedId: string | null,
    onPhotoClick: (id: string) => void 
}> = ({ photos, appState, focusedId, onPhotoClick }) => {
    
    return (
        <group>
            {photos.map((photo) => {
                const isFocused = focusedId === photo.id;
                return (
                   <PhotoItem 
                     key={photo.id} 
                     photo={photo} 
                     appState={appState} 
                     isFocused={isFocused}
                     onClick={() => onPhotoClick(photo.id)}
                   />
                );
            })}
        </group>
    );
};

const PhotoItem: React.FC<{ 
    photo: PhotoData, 
    appState: AppState, 
    isFocused: boolean,
    onClick: () => void 
}> = ({ photo, appState, isFocused, onClick }) => {
    const ref = useRef<THREE.Group>(null);
    const texture = useMemo(() => new THREE.TextureLoader().load(photo.url), [photo.url]);
    
    useFrame((state, delta) => {
        if(!ref.current) return;
        
        let target = appState === AppState.FORMED ? photo.position : photo.chaosPosition;
        let targetScale = 1;
        
        if (isFocused) {
            // Move to camera front
            const camDir = new THREE.Vector3();
            state.camera.getWorldDirection(camDir);
            target = state.camera.position.clone().add(camDir.multiplyScalar(3)); // 3 units in front
            targetScale = 2.5;
            ref.current.lookAt(state.camera.position);
        } else {
             // slowly rotate to face center or out?
             ref.current.lookAt(0, photo.position.y, 0); // Look at trunk
        }

        easing.damp3(ref.current.position, target, isFocused ? 0.4 : 1.2, delta);
        easing.damp(ref.current.scale, "x", targetScale, 0.5, delta);
        easing.damp(ref.current.scale, "y", targetScale, 0.5, delta);
        easing.damp(ref.current.scale, "z", targetScale, 0.5, delta);
    });

    return (
        <group ref={ref} onClick={(e) => { e.stopPropagation(); onClick(); }}>
            <mesh renderOrder={isFocused ? 9999 : 1}>
                <boxGeometry args={[0.8, 0.8, 0.05]} />
                <meshPhysicalMaterial 
                    color={COLORS.GOLD} 
                    metalness={1} 
                    roughness={0.2} 
                    depthTest={!isFocused}
                />
            </mesh>
            <mesh position={[0, 0, 0.03]} renderOrder={isFocused ? 10000 : 2}>
                <planeGeometry args={[0.7, 0.7]} />
                <meshBasicMaterial 
                    map={texture} 
                    depthTest={!isFocused}
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
};

// Ambient Particles (Snow)
const SnowParticles = () => {
   const count = 1000;
   const mesh = useRef<THREE.InstancedMesh>(null);
   const dummy = useMemo(() => new THREE.Object3D(), []);
   const particles = useMemo(() => {
     const temp = [];
     for(let i=0; i<count; i++) {
        temp.push({
            x: (Math.random() - 0.5) * 30,
            y: Math.random() * 20,
            z: (Math.random() - 0.5) * 30,
            speed: 0.5 + Math.random() * 1
        })
     }
     return temp;
   }, []);

   useFrame((state, delta) => {
     if(!mesh.current) return;
     particles.forEach((p, i) => {
        p.y -= p.speed * delta;
        if(p.y < -10) p.y = 20;
        dummy.position.set(p.x, p.y, p.z);
        dummy.scale.setScalar(0.05);
        dummy.updateMatrix();
        mesh.current!.setMatrixAt(i, dummy.matrix);
     });
     mesh.current.instanceMatrix.needsUpdate = true;
   });

   return (
     <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.6} />
     </instancedMesh>
   )
}

const LuxuryTree: React.FC<LuxuryTreeProps> = (props) => {
  return (
    <group>
        <LeafParticles appState={props.appState} />
        <TrunkParticles appState={props.appState} />
        <Ornaments appState={props.appState} />
        <UserPhotos {...props} />
        <SnowParticles />
        {/* Golden Spirals would be standard Line Loop or Tube, omitted for brevity but conceptually similar to Trunk */}
    </group>
  );
};

export default LuxuryTree;