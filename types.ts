import * as THREE from 'three';

export enum AppState {
  CHAOS = 'CHAOS',
  FORMED = 'FORMED',
}

export type ParticleData = {
  initialPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  chaosPos: THREE.Vector3;
  color: THREE.Color;
  size: number;
};

export interface HandGesture {
  name: 'None' | 'Spread' | 'Fist' | 'Pinch';
  confidence: number;
  pinchDistance?: number;
  position?: { x: number; y: number };
}

export interface PhotoData {
  id: string;
  url: string;
  position: THREE.Vector3; // Tree position
  chaosPosition: THREE.Vector3; // Chaos position
}
