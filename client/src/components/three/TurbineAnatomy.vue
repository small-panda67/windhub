<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTurbine } from '../../three/legacyWindFlow/turbine.js';
import { createRegistry } from '../../three/legacyWindFlow/registry.js';

const props = defineProps({
  selectedPart: { type: String, default: '' },
  spin: { type: Boolean, default: true },
});

const emit = defineEmits(['select', 'ready']);
const host = ref(null);
const failed = ref(false);

let renderer;
let scene;
let camera;
let controls;
let raf = 0;
let ready = false;
const clock = new THREE.Clock();
const parts = new Map();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPoint = null;
let hoveredCode = '';
let autoRotate = true;
let resizeObserver;

const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const LEGACY_PART_GROUPS = {
  blade: ["blades"],
  hub: ["hub"],
  "pitch-system": ["pitch-system"],
  "main-shaft": ["main-shaft", "main-bearing"],
  gearbox: ["gearbox", "brake"],
  generator: ["generator"],
  nacelle: ["nacelle", "bedplate", "anemometer"],
  "yaw-system": ["yaw-system"],
  tower: ["tower", "tower-cable"],
  foundation: ["foundation", "converter"],
};

function registerPart(code, groups, center) {
  const list = Array.isArray(groups) ? groups : [groups];
  for (const group of list) {
    group.userData.partCode = code;
    group.traverse((object) => {
      object.userData.partCode = code;
      if (!object.isMesh) return;
      if (Array.isArray(object.material)) {
        object.material = object.material.map((material) => material.clone());
        object.material.forEach((material) => {
          object.userData.baseColor ??= [];
          object.userData.baseColor.push(material.color.clone());
        });
      } else if (object.material) {
        object.material = object.material.clone();
        object.userData.baseColor = object.material.color.clone();
        object.userData.baseOpacity = object.material.opacity;
      }
    });
  }
  parts.set(code, { groups: list, center: new THREE.Vector3(...center) });
}

function buildTurbine() {
  // 与三维风场展项使用同一台旧版 5.0 MW 机组模型。
  const tempScene = new THREE.Scene();
  const registry = createRegistry();
  createTurbine(tempScene, registry);
  registry.finalize();

  const root = new THREE.Group();
  for (const child of [...tempScene.children]) root.add(child);
  const rawBox = new THREE.Box3().setFromObject(root);
  const rawHeight = Math.max(1, rawBox.max.y - rawBox.min.y);
  const scale = 148 / rawHeight;
  root.scale.setScalar(scale);
  const towerCenter = registry.parts.get("tower")?.center || new THREE.Vector3();
  root.position.set(
    -towerCenter.x * scale,
    -rawBox.min.y * scale,
    -towerCenter.z * scale,
  );
  scene.add(root);
  root.updateWorldMatrix(true, true);

  for (const [code, keys] of Object.entries(LEGACY_PART_GROUPS)) {
    const groups = [];
    for (const key of keys) {
      const part = registry.parts.get(key);
      if (!part) continue;
      for (const entry of part.objects) {
        if (!groups.includes(entry.object)) groups.push(entry.object);
      }
    }
    if (!groups.length) continue;
    const box = new THREE.Box3();
    for (const group of groups) box.expandByObject(group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    registerPart(code, groups, center.toArray());
  }

  // 地面与定位环
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(90, 64),
    new THREE.MeshStandardMaterial({ color: 0x081a1e, roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.02;
  scene.add(ground);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(26, 26.4, 96),
    new THREE.MeshBasicMaterial({ color: 0x2fd3b4, transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  scene.add(ring);
}

function eachMaterial(object, apply) {
  if (!object.isMesh || !object.material) return;
  const materials = Array.isArray(object.material) ? object.material : [object.material];
  materials.forEach((material, index) => {
    const base = Array.isArray(object.userData.baseColor)
      ? object.userData.baseColor[index]
      : object.userData.baseColor;
    apply(material, base || material.color);
  });
}

function applySelection(code) {
  parts.forEach((item, key) => {
    const active = key === code;
    for (const group of item.groups) {
      group.traverse((object) => {
        eachMaterial(object, (material, base) => {
          material.color.copy(base);
          if (active) {
            if (material.emissive) {
              material.emissive.setHex(0x2fd3b4);
              material.emissiveIntensity = 0.55;
            }
            material.transparent = false;
            material.opacity = 1;
            material.depthWrite = true;
          } else if (code) {
            if (material.emissive) material.emissiveIntensity = 0;
            material.transparent = true;
            material.opacity = 0.28;
            material.depthWrite = false;
          } else {
            if (material.emissive) material.emissiveIntensity = 0;
            material.transparent = false;
            material.opacity = 1;
            material.depthWrite = true;
          }
        });
      });
    }
  });
}

function focusPart(code) {
  const part = parts.get(code);
  if (!part || !controls) return;
  controls.target.copy(part.center);
  const dir = new THREE.Vector3(1, 0.35, 1).normalize();
  const distance = code === 'blade' ? 120 : 55;
  camera.position.copy(part.center.clone().add(dir.multiplyScalar(distance)));
  controls.update();
}

function onClick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...parts.values()].flatMap((p) => p.groups), true);
  if (hits.length) {
    const code = hits[0].object.userData.partCode;
    if (code) emit('select', code);
  }
}

function onPointerDown(event) {
  downPoint = { x: event.clientX, y: event.clientY };
  autoRotate = false;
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
  const hits = raycaster.intersectObjects([...parts.values()].flatMap((p) => p.groups), true);
  const code = hits[0]?.object?.userData?.partCode || '';
  if (code !== hoveredCode) {
    hoveredCode = code;
    renderer.domElement.style.cursor = code ? 'pointer' : 'grab';
  }
}

function resize() {
  if (!renderer || !host.value) return;
  const { clientWidth, clientHeight } = host.value;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
}

function animate() {
  raf = requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  if (props.spin && !reduceMotion && autoRotate) {
    controls.target.y += Math.sin(clock.elapsedTime * 0.1) * 0.002;
  }
  controls.update();
  renderer.render(scene, camera);
}

function init() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x041014, 0.0035);
  camera = new THREE.PerspectiveCamera(40, host.value.clientWidth / host.value.clientHeight, 0.5, 900);
  camera.position.set(150, 158, 205);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(host.value.clientWidth, host.value.clientHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  host.value.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 70, 0);
  controls.minDistance = 22;
  controls.maxDistance = 280;
  controls.maxPolarAngle = Math.PI / 1.95;

  scene.add(new THREE.HemisphereLight(0xc8fff4, 0x17322f, 2.1));
  const key = new THREE.DirectionalLight(0xfff2dc, 3.1);
  key.position.set(40, 120, 60);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x2fd3b4, 1.9);
  rim.position.set(-60, 40, -40);
  scene.add(rim);
  const fill = new THREE.PointLight(0x5aa9ff, 120, 200, 2);
  fill.position.set(30, 40, -60);
  scene.add(fill);

  buildTurbine();
  applySelection(props.selectedPart);
  addEventListener('resize', resize);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  resize();
  requestAnimationFrame(resize);
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host.value);
  ready = true;
  emit('ready');
  animate();
}

watch(() => props.selectedPart, (code) => {
  if (ready) applySelection(code);
});

onMounted(() => {
  try {
    init();
  } catch (error) {
    console.warn('[anatomy] WebGL unavailable', error);
    failed.value = true;
  }
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  removeEventListener('resize', resize);
  resizeObserver?.disconnect();
  if (renderer) {
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
  }
  scene?.traverse((object) => {
    object.geometry?.dispose?.();
    if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose());
    else object.material?.dispose?.();
  });
  controls?.dispose();
  renderer?.dispose();
});

defineExpose({ focusPart });
</script>

<template>
  <div ref="host" class="anatomy-canvas">
    <div v-if="failed" class="scene-fallback"><p>当前浏览器无法启用 WebGL，三维解剖不可用。</p></div>
  </div>
</template>




