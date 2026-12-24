import * as THREE from "three";

export const COLORS = {
  skyTop: 0x01070f,
  skyHorizon: 0x0d3038,
  skyGround: 0x020d0b,
  fog: 0x081f1d,
  sun: 0xffb77a,
  groundLow: 0x081e19,
  groundHigh: 0x173a2e,
  groundDry: 0x293225,
  concrete: 0x5f7068,
  concreteDark: 0x3b4b45,
  steel: 0x5a7a70,
  steelDark: 0x243c35,
  steelLight: 0x8aa69b,
  tower: 0xdfe9df,
  towerShade: 0x9db2a7,
  blade: 0xedf3ec,
  bladeRoot: 0xb9c9bf,
  green: 0x3fae83,
  greenBright: 0x62e0bd,
  greenGlow: 0x8ff5d4,
  copper: 0xc27b4c,
  copperDark: 0x8e5a38,
  amber: 0xffb45e,
  amberBright: 0xffd28a,
  cyan: 0x63d8ea,
  cyanBright: 0xa8f2ff,
  white: 0xf2f8f1,
  red: 0xff6258,
  dark: 0x14231f,
  glass: 0x9fe8cc,
  cable: 0x2c3f39,
  porcelain: 0xcfd9d2,
  insulator: 0x9fb7ad,
  water: 0x174039
};

export function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.58,
    metalness: 0.18,
    ...options
  });
}

export function metal(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.72,
    ...options
  });
}

export function ghost(color, opacity = 0.26, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    roughness: 0.28,
    metalness: 0.24,
    side: THREE.DoubleSide,
    ...options
  });
}

export function ghostShell(color, opacity = 0.26, options = {}) {
  const material = ghost(color, opacity, options);
  material.userData.ghostShell = true;
  return material;
}

export function glow(color, intensity = 1.4, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.35,
    metalness: 0.1,
    ...options
  });
}

export function lineMaterial(color, opacity = 0.5) {
  return new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false
  });
}
