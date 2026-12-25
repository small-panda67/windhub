<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import * as THREE from 'three';
import { createFarmTurbineInstance, createFarmTurbinePrototype } from '@/three/legacyWindFlow/farmTurbine.js';

const host = ref(null);
const failed = ref(false);
let renderer;
let scene;
let camera;
let frame = 0;
let raf = 0;
let running = true;
let observer;
const turbines = [];
let turbinePrototype = null;
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

function makeTurbine(x, z, scale, speed) {
  if (!turbinePrototype) turbinePrototype = createFarmTurbinePrototype();
  const { root: group, rotor } = createFarmTurbineInstance(
    turbinePrototype,
    { code: `HERO-${turbines.length + 1}`, x, z },
    { rotorDiameter: 10.28 * scale },
    0,
  );
  scene.add(group);
  turbines.push({ group, rotor, speed });
}

function makeParticles() {
  const count = 420;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 36;
    positions[i * 3 + 1] = Math.random() * 10;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 26;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0x7fe6d2, size: 0.055, transparent: true, opacity: 0.55,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  scene.add(points);
  return points;
}

function init() {
  // The hero can be mounted repeatedly during route transitions. Clear the
  // module-level registries so a remount never keeps updating stale objects.
  turbines.length = 0;
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050e11, 0.022);
  camera = new THREE.PerspectiveCamera(42, host.value.clientWidth / host.value.clientHeight, 0.1, 120);
  camera.position.set(14, 8.6, 20);
  camera.lookAt(0, 3.8, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(host.value.clientWidth, host.value.clientHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.value.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight(0x9ff5e4, 0x04121a, 1.4);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xf4fffb, 2.4);
  key.position.set(9, 14, 7);
  scene.add(key);
  const rim = new THREE.PointLight(0x2fd3b4, 80, 40, 2);
  rim.position.set(-9, 6, -9);
  scene.add(rim);
  const warm = new THREE.PointLight(0xf2a63c, 25, 30, 2);
  warm.position.set(11, 3, 4);
  scene.add(warm);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(46, 64),
    new THREE.MeshStandardMaterial({ color: 0x07191d, roughness: 0.95, metalness: 0.05 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const grid = new THREE.GridHelper(70, 70, 0x1d4f50, 0x113335);
  grid.material.transparent = true;
  grid.material.opacity = 0.32;
  grid.position.y = 0.012;
  scene.add(grid);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(13.4, 13.46, 96),
    new THREE.MeshBasicMaterial({ color: 0x2fd3b4, transparent: true, opacity: 0.32, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  makeTurbine(-9.6, -3.4, 1.02, 0.55);
  makeTurbine(0.4, 1.2, 0.86, 0.72);
  makeTurbine(10.2, -6.2, 0.96, 0.48);
  makeParticles();

  host.value.addEventListener('pointermove', onPointerMove);
  window.addEventListener('resize', resize);
  const io = new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting;
    if (running && !raf) animate();
  }, { threshold: 0.05 });
  observer = io;
  io.observe(host.value);
  animate();
}

function onPointerMove(event) {
  const rect = host.value.getBoundingClientRect();
  pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
  pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
}

function resize() {
  if (!renderer || !host.value) return;
  const { clientWidth, clientHeight } = host.value;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
}

function animate() {
  if (!running) {
    raf = 0;
    return;
  }
  // Reduced-motion users only need a still frame. Avoid keeping a 60fps loop
  // alive when the scene is intentionally static, which also saves battery.
  if (reduceMotion) {
    renderer.render(scene, camera);
    raf = 0;
    return;
  }
  raf = requestAnimationFrame(animate);
  const dt = 0.016;
  frame += dt;
  pointer.x += (pointer.tx - pointer.x) * 0.04;
  pointer.y += (pointer.ty - pointer.y) * 0.04;
  camera.position.x = 14 + pointer.x * 2.4;
  camera.position.y = 8.6 - pointer.y * 1.2;
  camera.lookAt(0, 3.8, 0);

  turbines.forEach((t, i) => {
    t.rotor.rotation.z += dt * (t.speed + Math.sin(frame * 0.4 + i) * 0.08);
    t.group.rotation.y = Math.sin(frame * 0.08 + i) * 0.05;
  });
  scene.children.forEach((child) => {
    if (child.isPoints) {
      const pos = child.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        let x = pos.getX(i) + dt * 2.1;
        if (x > 18) x = -18;
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }
  });
  renderer.render(scene, camera);
}

onMounted(() => {
  try {
    init();
  } catch (error) {
    console.warn('[hero] WebGL unavailable', error);
    failed.value = true;
  }
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  observer?.disconnect();
  host.value?.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('resize', resize);
  // The hero clones share geometry, material, and texture resources with the
  // hidden prototype. Dispose every GPU resource once across both roots.
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const collect = (root) => root?.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of objectMaterials) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) textures.add(value);
      }
    }
  });
  collect(scene);
  collect(turbinePrototype);
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
  renderer?.dispose();
  turbines.length = 0;
  turbinePrototype = null;
});
</script>

<template>
  <div ref="host" class="hero-canvas" aria-hidden="true">
    <div v-if="failed" class="hero-fallback">
      <svg viewBox="0 0 600 420" fill="none">
        <g stroke="#2FD3B4" stroke-width="1.4" opacity=".7">
          <circle cx="300" cy="210" r="188" opacity=".25" />
          <circle cx="300" cy="210" r="120" opacity=".18" />
          <path d="M300 210V72M300 210l120 68M300 210l-120 68" stroke-width="7" stroke-linecap="round" />
          <circle cx="300" cy="210" r="14" fill="#2FD3B4" stroke="none" />
        </g>
      </svg>
    </div>
  </div>
</template>
