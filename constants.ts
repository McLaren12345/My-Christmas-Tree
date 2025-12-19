import * as THREE from 'three';

// --- Colors ---
export const COLORS = {
  BACKGROUND: '#000502',
  EMERALD: '#046307',
  DEEP_GREEN: '#013220',
  GOLD: '#FFD700',
  SILVER: '#C0C0C0',
  DEEP_RED: '#8B0000',
  RUBY: '#E0115F',
  TRUNK: '#4a3728',
};

// --- Configs ---
export const LEAF_COUNT = 40000;
export const TRUNK_COUNT = 6000;
export const DUST_COUNT = 2000;
export const TREE_HEIGHT = 15;
export const TREE_BASE_RADIUS = 6;
export const CHAOS_RADIUS = 12;

// --- Generators ---

/**
 * Generates points for the pine tree needles (Sawtooth/Cone logic)
 */
export const generateLeafPositions = (count: number) => {
  const positions: Float32Array = new Float32Array(count * 3);
  const chaosPositions: Float32Array = new Float32Array(count * 3);
  const colors: Float32Array = new Float32Array(count * 3);

  const color1 = new THREE.Color(COLORS.EMERALD);
  const color2 = new THREE.Color(COLORS.DEEP_GREEN);
  const tempColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    // 1. FORMED STATE (Pine Tree)
    const yPercent = Math.random(); 
    // Bias towards bottom for fullness
    const y = yPercent * TREE_HEIGHT; 
    
    // Cone radius at this height
    const maxRadius = TREE_BASE_RADIUS * (1 - yPercent);
    // Sawtooth logic: creates layers
    const tier = Math.floor(yPercent * 10);
    const tierFactor = (yPercent * 10) - tier; // 0 to 1 within tier
    const effectiveRadius = maxRadius * (0.4 + 0.6 * Math.random()); // Volume

    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * effectiveRadius; // Uniform disk distribution

    const x = r * Math.cos(angle);
    const z = r * Math.sin(angle);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y - TREE_HEIGHT / 2 + 2; // Offset to center vertically roughly
    positions[i * 3 + 2] = z;

    // 2. CHAOS STATE (Sphere)
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const cr = CHAOS_RADIUS * Math.cbrt(Math.random()); // Random point inside sphere
    
    chaosPositions[i * 3] = cr * Math.sin(phi) * Math.cos(theta);
    chaosPositions[i * 3 + 1] = cr * Math.sin(phi) * Math.sin(theta);
    chaosPositions[i * 3 + 2] = cr * Math.cos(phi);

    // 3. COLOR
    tempColor.lerpColors(color2, color1, Math.random());
    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  return { positions, chaosPositions, colors };
};

/**
 * Generates points for the trunk (Spiral Roots + Cylinder)
 */
export const generateTrunkPositions = (count: number) => {
  const positions = new Float32Array(count * 3);
  const chaosPositions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    // Formed
    const t = Math.random();
    let x, y, z;
    
    if (t < 0.2) {
      // Roots: Spiral
      const rt = t / 0.2; // 0 to 1
      const angle = rt * Math.PI * 8;
      const r = (1 - rt) * 3 + 0.5; // Wide to narrow
      y = (rt - 1) * 3 - (TREE_HEIGHT / 2) + 2;
      x = r * Math.cos(angle);
      z = r * Math.sin(angle);
    } else {
      // Trunk: Cylinder
      const tt = (t - 0.2) / 0.8; // 0 to 1
      y = tt * (TREE_HEIGHT * 0.8) - (TREE_HEIGHT / 2) + 2;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.6; // Thin trunk
      x = r * Math.cos(angle);
      z = r * Math.sin(angle);
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    // Chaos
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const cr = CHAOS_RADIUS * 0.5 * Math.cbrt(Math.random());
    chaosPositions[i * 3] = cr * Math.sin(phi) * Math.cos(theta);
    chaosPositions[i * 3 + 1] = cr * Math.sin(phi) * Math.sin(theta);
    chaosPositions[i * 3 + 2] = cr * Math.cos(phi);
  }

  return { positions, chaosPositions };
};
