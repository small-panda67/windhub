<template>
  <div class="turbine-viewer">
    <div class="viewer-toolbar">
      <div class="viewer-caption"><span class="live-indicator"></span><span>风力发电机组结构</span><small>交互式三维模型</small></div>
      <div class="viewer-actions">
        <button type="button" :class="{ active: exploded }" @click="toggleExplode"><Expand :size="15" />{{ exploded ? "合拢整机" : "拆解结构" }}</button>
        <button type="button" title="重置模型视角" aria-label="重置模型视角" @click="resetView"><RotateCcw :size="16" /></button>
      </div>
    </div>
    <div class="viewer-scene">
      <div ref="host" class="viewer-canvas" aria-label="可旋转的风力发电机三维模型"></div>
      <div class="viewer-hint">拖动旋转 · 滚轮缩放 · 点击部件查看说明</div>
    </div>
    <div class="viewer-parts">
      <button
        v-for="part in parts"
        :key="part.componentKey"
        type="button"
        :class="{ selected: activeKey === part.componentKey }"
        @click="selectPart(part.componentKey)"
      >{{ part.name }}</button>
    </div>
    <div v-if="activePart" class="component-note" aria-live="polite">
      <span class="component-index">{{ String(parts.findIndex((item) => item.componentKey === activeKey) + 1).padStart(2, "0") }}</span>
      <div><strong>{{ activePart.name }}</strong><p>{{ activePart.description }}</p></div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Expand, RotateCcw } from "@lucide/vue";

const props = defineProps({ components: { type: Array, default: () => [] } });
const defaults = [
  { componentKey: "foundation", name: "基础与锚栓", description: "承受塔筒与机组载荷，并将风机固定在地基上。" },
  { componentKey: "tower", name: "塔筒", description: "支撑机舱和叶轮，为设备提供安装高度并容纳检修通道。" },
  { componentKey: "nacelle", name: "机舱", description: "容纳主轴、齿轮箱、偏航系统和控制设备，保护传动部件。" },
  { componentKey: "generator", name: "发电机", description: "将叶轮传递的机械能转换为电能。" },
  { componentKey: "gearbox", name: "齿轮箱", description: "调整转子转速并将机械扭矩传递至发电机。" },
  { componentKey: "hub", name: "轮毂", description: "连接主轴与叶片，将叶片产生的扭矩汇集到传动系统。" },
  { componentKey: "blades", name: "叶片", description: "利用翼型产生升力，驱动风轮旋转并捕获风能。" },
  { componentKey: "yaw", name: "偏航与变桨系统", description: "调整机舱迎风方向与叶片桨距，以提高效率并保护机组。" }
];
const parts = computed(() => props.components.length ? props.components : defaults);
const host = ref(null);
const activeKey = ref("blades");
const exploded = ref(false);
const activePart = computed(() => parts.value.find((part) => part.componentKey === activeKey.value) || parts.value[0]);
let renderer;
let scene;
let camera;
let controls;
let frameId;
let resizeObserver;
let raycaster;
let pointer;
let rotor;
let tracks = [];
let selectable = [];
let animationClock;

const palette = {
  dark: new THREE.MeshStandardMaterial({ color: 0x36544d, roughness: 0.68, metalness: 0.38 }),
  tower: new THREE.MeshStandardMaterial({ color: 0xe5e8e1, roughness: 0.52, metalness: 0.28 }),
  blade: new THREE.MeshStandardMaterial({ color: 0xf1f3ed, roughness: 0.48, metalness: 0.22, side: THREE.DoubleSide }),
  green: new THREE.MeshStandardMaterial({ color: 0x4cb68d, roughness: 0.42, metalness: 0.25 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xc68156, roughness: 0.48, metalness: 0.55 }),
  foundation: new THREE.MeshStandardMaterial({ color: 0x8c9b94, roughness: 0.85 })
};

function registerMesh(mesh, key, folded, separated) {
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map((material) => material.clone()) : mesh.material.clone();
  mesh.userData.componentKey = key;
  mesh.position.copy(folded);
  selectable.push(mesh);
  tracks.push({ object: mesh, folded, separated });
  return mesh;
}

function registerGroup(group, key, folded, separated) {
  group.userData.componentKey = key;
  group.position.copy(folded);
  tracks.push({ object: group, folded, separated });
  group.traverse((object) => {
    if (object.isMesh) {
      object.material = Array.isArray(object.material) ? object.material.map((material) => material.clone()) : object.material.clone();
      object.userData.componentKey ||= key;
      selectable.push(object);
    }
  });
  return group;
}

function makeModel() {
  const root = new THREE.Group();
  scene.add(root);
  const foundation = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.9, 0.45, 36), palette.foundation);
  foundation.castShadow = foundation.receiveShadow = true;
  registerMesh(foundation, "foundation", new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0, 0.25, 0));
  root.add(foundation);

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.58, 2.25, 32), palette.tower);
  lower.castShadow = lower.receiveShadow = true;
  registerMesh(lower, "tower", new THREE.Vector3(0, 1.58, 0), new THREE.Vector3(0, 1.38, 0));
  root.add(lower);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.38, 2.18, 32), palette.tower);
  upper.castShadow = upper.receiveShadow = true;
  registerMesh(upper, "tower", new THREE.Vector3(0, 3.76, 0), new THREE.Vector3(0, 3.98, 0));
  root.add(upper);

  const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.6, 0.72), palette.dark);
  nacelle.castShadow = nacelle.receiveShadow = true;
  registerMesh(nacelle, "nacelle", new THREE.Vector3(0, 5.05, -0.04), new THREE.Vector3(-1.25, 5.05, -0.04));
  root.add(nacelle);

  const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.5), palette.copper);
  gearbox.castShadow = true;
  registerMesh(gearbox, "gearbox", new THREE.Vector3(0.1, 5.05, 0), new THREE.Vector3(1.55, 5.05, 0));
  root.add(gearbox);
  const generator = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.78, 24), palette.green);
  generator.rotation.z = Math.PI / 2;
  generator.castShadow = true;
  registerMesh(generator, "generator", new THREE.Vector3(0.5, 5.05, -0.05), new THREE.Vector3(2.45, 5.05, -0.05));
  root.add(generator);

  const yawRing = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.13, 28), palette.copper);
  yawRing.castShadow = true;
  registerMesh(yawRing, "yaw", new THREE.Vector3(0, 4.86, 0), new THREE.Vector3(-0.52, 4.7, 0.06));
  root.add(yawRing);

  rotor = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 18), palette.green);
  hub.userData.componentKey = "hub";
  hub.castShadow = true;
  rotor.add(hub);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.11, 0.12);
  bladeShape.quadraticCurveTo(-0.28, 0.8, -0.22, 1.75);
  bladeShape.quadraticCurveTo(-0.18, 2.5, 0.02, 3.0);
  bladeShape.quadraticCurveTo(0.12, 2.45, 0.15, 1.7);
  bladeShape.quadraticCurveTo(0.12, 0.75, 0.1, 0.12);
  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.1, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.035, bevelThickness: 0.035 });
  for (let i = 0; i < 3; i += 1) {
    const blade = new THREE.Mesh(bladeGeometry, palette.blade);
    blade.rotation.z = i * Math.PI * 2 / 3;
    blade.position.z = -0.05;
    blade.userData.componentKey = "blades";
    blade.castShadow = true;
    rotor.add(blade);
  }
  registerGroup(rotor, "blades", new THREE.Vector3(0, 5.05, 0.65), new THREE.Vector3(0, 5.05, 2.05));
  root.add(rotor);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x102e25, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);
  const grid = new THREE.GridHelper(16, 24, 0x3c7a64, 0x224a3b);
  grid.position.y = 0.005;
  scene.add(grid);
}

function initScene() {
  if (!host.value) return;
  const width = Math.max(host.value.clientWidth, 320);
  const height = Math.max(host.value.clientHeight, 320);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x081f19);
  scene.fog = new THREE.Fog(0x081f19, 14, 28);
  camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(7.6, 6.2, 9.8);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.value.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xbfe8d9, 0x1a332a, 1.7));
  const keyLight = new THREE.DirectionalLight(0xfff3df, 2.6);
  keyLight.position.set(-5, 9, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x62e0bd, 1.3);
  rimLight.position.set(6, 5, -6);
  scene.add(rimLight);
  makeModel();
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2.7, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 6;
  controls.maxDistance = 17;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.update();
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  renderer.domElement.addEventListener("pointerdown", onPick);
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host.value);
  animationClock = new THREE.Clock();
  animate();
}

function onPick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const selected = raycaster.intersectObjects(selectable, false)[0]?.object;
  if (selected?.userData.componentKey) selectPart(selected.userData.componentKey);
}

function selectPart(key) {
  activeKey.value = key;
  selectable.forEach((mesh) => {
    const material = mesh.material;
    if (!material?.color) return;
    material.emissive.set(mesh.userData.componentKey === key ? 0x174c37 : 0x000000);
    material.emissiveIntensity = mesh.userData.componentKey === key ? 0.36 : 0;
  });
}

function animate() {
  frameId = requestAnimationFrame(animate);
  const delta = Math.min(animationClock.getDelta(), 0.04);
  if (rotor) rotor.rotation.z += delta * 0.2;
  const progress = 1 - Math.exp(-delta * 6.5);
  for (const track of tracks) {
    const destination = exploded.value ? track.separated : track.folded;
    track.object.position.lerp(destination, progress);
  }
  controls?.update();
  renderer?.render(scene, camera);
}

function resize() {
  if (!host.value || !renderer || !camera) return;
  const width = Math.max(host.value.clientWidth, 320);
  const height = Math.max(host.value.clientHeight, 320);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function toggleExplode() {
  exploded.value = !exploded.value;
}

function resetView() {
  camera.position.set(7.6, 6.2, 9.8);
  controls.target.set(0, 2.7, 0);
  controls.update();
  exploded.value = false;
}

onMounted(initScene);
onBeforeUnmount(() => {
  cancelAnimationFrame(frameId);
  resizeObserver?.disconnect();
  if (renderer) {
    renderer.domElement.removeEventListener("pointerdown", onPick);
    renderer.dispose();
    renderer.domElement.remove();
  }
  scene?.traverse((object) => {
    object.geometry?.dispose?.();
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
    else object.material?.dispose?.();
  });
  controls?.dispose();
});
</script>
