<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import * as THREE from 'three';

const host = ref(null);
const failed = ref(false);
let renderer;
let scene;
let camera;
let frame = 0;
let raf = 0;
let running = true;
let observer;
const clocks = [];
const turbines = [];
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

function bladeGeometry(length = 8.6) {
  const rings = 9;
  const segments = 12;
  const positions = [];
  const indices = [];
  for (let i = 0; i < rings; i += 1) {
    const t = i / (rings - 1);
    const r = t * length;
    const chord = 1.45 * (1 - 0.62 * t) + 0.05;
    const thickness = chord * 0.14;
    const twist = (1 - t) * 0.62;
    for (let j = 0; j < segments; j += 1) {
      const a = (j / segments) * Math.PI * 2;
      const x0 = Math.cos(a) * chord * 0.5;
      const z0 = Math.sin(a) * thickness * 0.5;
      const x = x0 * Math.cos(twist) - z0 * Math.sin(twist) + chord * 0.2;
      const z = x0 * Math.sin(twist) + z0 * Math.cos(twist);
      positions.push(x, r, z);
    }
  }
  for (let i = 0; i < rings - 1; i += 1) {
    for (let j = 0; j < segments; j += 1) {
      const a = i * segments + j;
      const b = i * segments + ((j + 1) % segments);
      const c = (i + 1) * segments + j;
      const d = (i + 1) * segments + ((j + 1) % segments);
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeTurbine(x, z, scale, speed) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  const shell = new THREE.MeshStandardMaterial({ color: 0xdce8e3, roughness: 0.55, metalness: 0.15 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x2fd3b4, roughness: 0.35, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x16343a, roughness: 0.7 });

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 7.1, 20), shell);
  tower.position.y = 3.55;
  group.add(tower);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.6, 0.24, 20), dark);
  base.position.y = 0.12;
  group.add(base);

  const nacelle = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.95, 6, 12), shell);
  nacelle.rotation.x = Math.PI / 2;
  nacelle.position.set(0, 7.18, -0.12);
  group.add(nacelle);

  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), accent);
  hub.position.set(0, 7.18, 0.48);
  group.add(hub);

  const rotor = new THREE.Group();
  rotor.position.copy(hub.position);
  const blade = bladeGeometry(8.4);
  for (let i = 0; i < 3; i += 1) {
    const mesh = new THREE.Mesh(blade, shell);
    mesh.rotation.z = (i / 3) * Math.PI * 2;
    mesh.castShadow = true;
    rotor.add(mesh);
  }
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 16), accent);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.06;
  rotor.add(spinner);
  group.add(rotor);
  scene.add(group);
  turbines.push({ group, rotor, speed });
  clocks.push(Math.random() * 2);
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
  clocks.length = 0;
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
  renderer?.dispose();
  scene?.traverse((object) => {
    object.geometry?.dispose?.();
    if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose());
    else object.material?.dispose?.();
  });
  turbines.length = 0;
  clocks.length = 0;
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
