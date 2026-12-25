<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createFarmTurbineInstance, createFarmTurbinePrototype } from '@/three/legacyWindFlow/farmTurbine.js';

const props = defineProps({
  sites: { type: Array, default: () => [] },
  models: { type: Array, default: () => [] },
  wakes: { type: Array, default: () => [] },
  windSpeed: { type: Number, default: 8 },
  windDir: { type: Number, default: 270 },
  selectedCode: { type: String, default: '' },
  showWake: { type: Boolean, default: true },
  showLabels: { type: Boolean, default: true },
  night: { type: Boolean, default: false },
  running: { type: Boolean, default: true },
});

const emit = defineEmits(['select', 'ready']);
const host = ref(null);
const failed = ref(false);

let renderer;
let labelRenderer;
let scene;
let camera;
let controls;
let raf = 0;
let ready = false;
const clock = new THREE.Clock();
const turbineMap = new Map();
const rotors = [];
let turbinePrototype = null;
let particles = null;
let flow = new THREE.Vector3(1, 0, 0);
let wakeGroup = null;
let arrow = null;
let downPoint = null;
let hovered = null;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function terrainHeight(x, z) {
  return Math.sin(x / 150) * 2.4 + Math.cos(z / 190) * 1.8 + Math.sin((x + z) / 260) * 2.1;
}

function flowVector(dirDeg) {
  const rad = (dirDeg * Math.PI) / 180;
  return new THREE.Vector3(-Math.sin(rad), 0, Math.cos(rad)).normalize();
}

function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(2000, 2000, 100, 100);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    pos.setY(i, terrainHeight(pos.getX(i), pos.getZ(i)));
  }
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    color: 0x0a2024, roughness: 0.94, metalness: 0.08, flatShading: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  scene.add(mesh);

  const grid = new THREE.GridHelper(1600, 40, 0x1a5555, 0x12383a);
  grid.material.transparent = true;
  grid.material.opacity = 0.16;
  grid.position.y = 0.4;
  scene.add(grid);
}

function buildTurbine(site) {
  const model = props.models.find((m) => m.id === site.modelId) || props.models[0] || {};
  const { root: group, rotor, scale, hubHeight } = createFarmTurbineInstance(
    turbinePrototype,
    site,
    model,
    terrainHeight(Number(site.x) || 0, Number(site.z) || 0),
  );
  const accentColor = { A: 0xf2a63c, B: 0x5aa9ff, C: 0x9d8cff }[site.lineId] || 0x2fd3b4;
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.65, 2.85, 40), new THREE.MeshBasicMaterial({
    color: accentColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide,
  }));
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(scale);
  ring.position.y = 0.48 * scale;
  group.add(ring);

  const label = document.createElement('div');
  label.className = 'turbine-label';
  label.innerHTML = `<strong>${site.code}</strong><span>${site.name || ''}</span>`;
  const labelObject = new CSS2DObject(label);
  labelObject.position.set(0, 14.8 * scale, 0);
  labelObject.center.set(0.5, 1);
  group.add(labelObject);

  group.traverse((object) => {
    object.userData.rootCode = site.code;
  });
  scene.add(group);
  turbineMap.set(site.code, { group, rotor, label, labelObject, ring, scale, hubHeight });
  rotors.push({ rotor, speed: 0.55 + Math.random() * 0.3, offset: Math.random() * 10 });
  return group;
}

function rebuildTurbines() {
  turbineMap.forEach((item) => {
    scene.remove(item.group);
    item.label.remove();
    item.ring.geometry.dispose();
    item.ring.material.dispose();
  });
  turbineMap.clear();
  rotors.length = 0;
  if (!turbinePrototype) turbinePrototype = createFarmTurbinePrototype();
  props.sites.filter((s) => s.enabled !== false).forEach(buildTurbine);
  applySelection(props.selectedCode);
}

function buildParticles() {
  const count = 900;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 1500;
    positions[i * 3 + 1] = 8 + Math.random() * 190;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 1500;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0x8fe9d8, size: 2.4, transparent: true, opacity: 0.5, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  particles = new THREE.Points(geometry, material);
  scene.add(particles);
}

function rebuildWake() {
  if (wakeGroup) {
    scene.remove(wakeGroup);
    wakeGroup.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  }
  wakeGroup = new THREE.Group();
  if (props.showWake) {
    props.wakes.forEach((wake) => {
      const a = turbineMap.get(wake.from);
      const b = turbineMap.get(wake.to);
      if (!a || !b) return;
      const start = new THREE.Vector3(a.group.position.x, a.hubHeight, a.group.position.z);
      const end = new THREE.Vector3(b.group.position.x, b.hubHeight, b.group.position.z);
      const mid = start.clone().lerp(end, 0.5);
      mid.y += 6;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(24);
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineDashedMaterial({
        color: 0x2fd3b4, transparent: true, opacity: 0.32 + Math.min(0.35, wake.loss * 2), dashSize: 8, gapSize: 6,
      });
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances();
      wakeGroup.add(line);
    });
  }
  scene.add(wakeGroup);
}

function updateWind() {
  flow = flowVector(props.windDir);
  if (arrow) {
    scene.remove(arrow);
    arrow.line.geometry.dispose();
    arrow.line.material.dispose();
    arrow.cone.geometry.dispose();
    arrow.cone.material.dispose();
  }
  arrow = new THREE.ArrowHelper(flow, new THREE.Vector3(0, 210, 0), 220, 0x2fd3b4, 26, 12);
  arrow.line.material.transparent = true;
  arrow.line.material.opacity = 0.5;
  arrow.cone.material.transparent = true;
  arrow.cone.material.opacity = 0.5;
  scene.add(arrow);
}

function applySelection(code) {
  turbineMap.forEach((item, key) => {
    const active = key === code;
    item.ring.material.opacity = active ? 1 : 0.55;
    item.ring.scale.setScalar(item.scale * (active ? 1.28 : 1));
    item.label.classList.toggle('is-active', active);
  });
}

function onClick(event) {
  if (!renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const roots = [...turbineMap.values()].map((t) => t.group);
  const hits = raycaster.intersectObjects(roots, true);
  if (hits.length) {
    const code = hits[0].object.userData.rootCode;
    if (code) emit('select', code);
  }
}

function onPointerDown(event) {
  downPoint = { x: event.clientX, y: event.clientY };
}

function onPointerUp(event) {
  if (!downPoint) return;
  const moved = Math.hypot(event.clientX - downPoint.x, event.clientY - downPoint.y);
  downPoint = null;
  if (moved < 6) onClick(event);
}

function onPointerMove(event) {
  if (!renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...turbineMap.values()].map((t) => t.group), true);
  renderer.domElement.style.cursor = hits.length ? 'pointer' : 'grab';
}

function resize() {
  if (!renderer || !host.value) return;
  const { clientWidth, clientHeight } = host.value;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
  labelRenderer.setSize(clientWidth, clientHeight);
}

function animate() {
  raf = requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const spin = reduceMotion || !props.running ? 0 : (0.25 + props.windSpeed * 0.075);
  rotors.forEach((item) => {
    item.rotor.rotation.z += dt * spin * item.speed;
  });
  if (particles) {
    const pos = particles.geometry.attributes.position;
    const step = props.windSpeed * 2.2 * dt;
    for (let i = 0; i < pos.count; i += 1) {
      let x = pos.getX(i) + flow.x * step;
      let z = pos.getZ(i) + flow.z * step;
      if (x > 800) x -= 1600;
      if (x < -800) x += 1600;
      if (z > 800) z -= 1600;
      if (z < -800) z += 1600;
      pos.setX(i, x);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
  }
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

function init() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(props.night ? 0x03090c : 0x07161a, 0.00055);
  camera = new THREE.PerspectiveCamera(46, host.value.clientWidth / host.value.clientHeight, 1, 5000);
  camera.position.set(860, 500, 1040);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.setSize(host.value.clientWidth, host.value.clientHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = props.night ? 0.9 : 1.2;
  host.value.appendChild(renderer.domElement);

  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(host.value.clientWidth, host.value.clientHeight);
  labelRenderer.domElement.className = 'label-layer';
  host.value.appendChild(labelRenderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 60, 0);
  controls.minDistance = 160;
  controls.maxDistance = 1800;
  controls.maxPolarAngle = Math.PI / 2.08;
  controls.enablePan = true;

  const hemi = new THREE.HemisphereLight(0xa7f3e4, 0x061418, props.night ? 0.7 : 1.35);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff6e8, props.night ? 0.9 : 2.2);
  key.position.set(420, 700, 380);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x4ea5c8, 0.5);
  fill.position.set(-500, 300, -400);
  scene.add(fill);

  buildTerrain();
  buildParticles();
  rebuildTurbines();
  updateWind();
  rebuildWake();

  addEventListener('resize', resize);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  resize();
  ready = true;
  emit('ready');
  animate();
}

watch(() => props.sites, () => {
  if (ready) {
    rebuildTurbines();
    rebuildWake();
  }
}, { deep: true });

watch(() => props.selectedCode, (code) => applySelection(code));
watch(() => props.showWake, rebuildWake);
watch(() => props.showLabels, (show) => {
  turbineMap.forEach((item) => { item.labelObject.visible = show; });
});
watch(() => props.night, (night) => {
  scene.fog.color.set(night ? 0x03090c : 0x07161a);
  renderer.toneMappingExposure = night ? 0.9 : 1.2;
});
watch(() => [props.windSpeed, props.windDir], () => updateWind());
watch(() => props.wakes, rebuildWake, { deep: true });

onMounted(() => {
  try {
    init();
  } catch (error) {
    console.warn('[scene] WebGL unavailable', error);
    failed.value = true;
  }
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  removeEventListener('resize', resize);
  if (renderer) {
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
  }
  // Clones share every source geometry and material. Dispose each GPU resource
  // once across the live scene and the detached prototype.
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const collect = (root) => root?.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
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
  turbinePrototype = null;
  controls?.dispose();
  renderer?.dispose();
  labelRenderer?.domElement?.remove();
  turbineMap.forEach((item) => item.label.remove());
});
</script>

<template>
  <div ref="host" class="scene-canvas" :class="{ 'is-night': night }">
    <div v-if="failed" class="scene-fallback">
      <p>当前浏览器无法启用 WebGL。</p>
      <p>你仍然可以在右侧读取机组数据，或前往仿真实验室。</p>
    </div>
  </div>
</template>

