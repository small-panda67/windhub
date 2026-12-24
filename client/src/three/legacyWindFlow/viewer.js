import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createWindScene } from "./scene.js";
import { DEFAULT_META, computeWindState } from "../../data/legacy-wind-flow.js";

const clamp = THREE.MathUtils.clamp;
const damp = (current, target, lambda, dt) => THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const STAGE_DIRECTIONS = [
  new THREE.Vector3(0.62, 0.42, 0.96).normalize(),
  new THREE.Vector3(0.58, 0.32, 0.95).normalize(),
  new THREE.Vector3(1, 0.3, 0.12).normalize(),
  new THREE.Vector3(1, 0.22, 0.08).normalize(),
  new THREE.Vector3(0.55, 0.36, 0.95).normalize(),
  new THREE.Vector3(0.12, 0.4, 1.0).normalize(),
  new THREE.Vector3(0.12, 0.3, 1.0).normalize()
];

const DEFAULT_POSITION = new THREE.Vector3(27, 16.5, 37);
const DEFAULT_TARGET = new THREE.Vector3(0, 5.2, 0.4);

function makeLabelElement(part) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "wfv-label";
  element.dataset.key = part.key;
  element.setAttribute("aria-label", `查看${part.name}说明`);

  const dot = document.createElement("span");
  dot.className = "wfv-label-dot";

  const body = document.createElement("span");
  body.className = "wfv-label-body";
  const name = document.createElement("strong");
  name.textContent = part.name;
  const en = document.createElement("em");
  en.textContent = part.enName || part.category || "";
  body.append(name, en);
  element.append(dot, body);

  return { element, name, en };
}

export class WindFlowViewer {
  constructor(host, { onSelect, onHover, onReady, onError, onDetailProgress, lowQuality } = {}) {
    this.host = host;
    this.callbacks = { onSelect, onHover, onReady, onError, onDetailProgress };
    this.lowQuality = lowQuality ?? (window.innerWidth < 900 || (navigator.hardwareConcurrency || 8) <= 4);
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.stages = [];
    this.meta = DEFAULT_META;
    this.partContent = new Map();
    this.activeStage = 0;
    this.selectedKey = null;
    this.hoveredKey = null;
    this.windSpeed = 9.5;
    this.windState = computeWindState(9.5, DEFAULT_META);
    this.playing = true;
    this.cutaway = true;
    this.showLabels = true;
    this.showFlows = true;
    this.bloomEnabled = !this.lowQuality;
    this.autoRotate = false;
    this.explode = 0;
    this.explodeTarget = 0;
    this.labelExploded = false;
    this.pitch = 0;
    this.pitchOverride = null;
    this.yaw = 0;
    this.yawTarget = 0;
    this.gearRatio = 1;
    this.elapsed = 0;
    this.pointerDown = null;
    this.hoverAt = 0;
    this.tween = null;
    this.lastHoverAt = 0;
    this.labelTimer = 0;
    this.disposed = false;
    this.labels = new Map();
    this.ghostMaterials = [];
    this.composer = null;
    this.stageRingTarget = 1;

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.animate = this.animate.bind(this);

    this.init();
  }

  init() {
    const width = Math.max(this.host.clientWidth, 480);
    const height = Math.max(this.host.clientHeight, 380);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.lowQuality ? 1.2 : 1.8));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.97;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.touchAction = "none";
    this.renderer.domElement.setAttribute("aria-label", "风力发电全流程三维模型");
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 420);
    this.camera.position.copy(DEFAULT_POSITION).multiplyScalar(1.35);
    this.camera.position.y += 8;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(3, 5, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.62;
    this.controls.zoomSpeed = 0.85;
    this.controls.panSpeed = 0.65;
    this.controls.minDistance = 2.8;
    this.controls.maxDistance = 95;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener("start", () => {
      this.tween = null;
      this.host.classList.add("is-dragging");
    });
    this.controls.addEventListener("end", () => {
      this.host.classList.remove("is-dragging");
      this.host.classList.remove("is-rotating");
    });

    this.model = createWindScene(this.scene, { lowQuality: this.lowQuality });
    this.decalMeshes = [];
    this.scene.traverse((object) => {
      if (object.isMesh && object.material?.userData?.decal) this.decalMeshes.push(object);
    });
    this.applyDecalVisibility();

    this.detailObjects = [];
    this.detailSpinners = [];
    this.detailKey = null;
    this.detailValue = 0;
    this.detailPlaying = false;
    this.detailStart = 0;
    this.detailDuration = 2800;
    this.lastDetailEmit = 0;
    this.scene.traverse((object) => {
      const detail = object.userData.detail;
      if (detail) {
        const entry = {
          object,
          detail,
          basePosition: object.position.clone(),
          baseRotation: object.rotation.clone(),
          shellMaterials: []
        };
        if (object.userData.detailShell && object.material) {
          const sources = Array.isArray(object.material) ? object.material : [object.material];
          const clones = sources.map((material) => material.clone());
          object.material = Array.isArray(object.material) ? clones : clones[0];
          for (const material of clones) {
            entry.shellMaterials.push({
              material,
              opacity: material.opacity,
              transparent: material.transparent,
              depthWrite: material.depthWrite
            });
          }
        }
        this.detailObjects.push(entry);
      }
      if (object.userData.detailSpin) {
        const spin = object.userData.detailSpin;
        this.detailSpinners.push({ object, key: spin.key, axis: spin.axis || "z", speed: spin.speed || 4 });
      }
    });
    this.applyDetail(null, 0);

    this.pickables = [];
    for (const part of this.model.parts.values()) {
      for (const mesh of part.meshes) this.pickables.push(mesh);
    }

    this.buildGhostTargets();
    this.buildStageRing();

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(width, height);
    Object.assign(this.labelRenderer.domElement.style, {
      position: "absolute",
      top: "0",
      left: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex: "2",
      overflow: "hidden"
    });
    this.host.appendChild(this.labelRenderer.domElement);

    this.tooltip = document.createElement("div");
    this.tooltip.className = "wfv-tooltip";
    this.tooltip.style.display = "none";
    this.host.appendChild(this.tooltip);

    this.renderer.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.renderer.domElement.addEventListener("pointerleave", this.handlePointerLeave);
    this.renderer.domElement.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.callbacks.onError?.("三维图形上下文已丢失，请刷新页面重试。");
    });

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.host);
    window.addEventListener("resize", this.handleResize);

    this.applyCutaway();
    this.ensureComposer();
    this.handleResize();
    this.tweenCamera(DEFAULT_POSITION, DEFAULT_TARGET, 1500);
    this.animate();
    this.callbacks.onReady?.();
  }

  buildStageRing() {
    this.stageRing = new THREE.Mesh(
      new THREE.RingGeometry(0.965, 1, 128),
      new THREE.MeshBasicMaterial({
        color: 0x62e0bd,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    this.stageRing.rotation.x = -Math.PI / 2;
    this.stageRing.position.set(-9, 0.035, 0);
    this.stageRing.visible = false;
    this.scene.add(this.stageRing);
  }

  buildGhostTargets() {
    this.ghostMaterials = [];
    for (const part of this.model.parts.values()) {
      if (!part.ghost) continue;
      for (const material of part.materials) {
        if (material.userData.ghostShell) {
          this.ghostMaterials.push({
            material,
            min: part.ghost.min,
            max: part.ghost.max,
            target: this.cutaway ? part.ghost.min : part.ghost.max
          });
        } else if (material.userData.decal) {
          this.ghostMaterials.push({
            material,
            min: 0.08,
            max: 1,
            target: this.cutaway ? 0.08 : 1
          });
        }
      }
    }
    for (const entry of this.ghostMaterials) {
      entry.material.opacity = entry.target;
      entry.material.transparent = true;
      entry.material.depthWrite = entry.target > 0.7;
    }
  }

  ensureComposer() {
    if (this.composer || this.lowQuality || !this.bloomEnabled) return;
    const width = this.host.clientWidth || 800;
    const height = this.host.clientHeight || 600;
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio?.(this.renderer.getPixelRatio());
    this.composer.setSize(width, height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.55, 0.82);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  setContent({ stages, parts, meta } = {}) {
    if (Array.isArray(stages)) this.stages = stages;
    if (Array.isArray(parts)) this.partContent = new Map(parts.map((part) => [part.key, part]));
    if (meta) {
      this.meta = meta;
      this.windState = computeWindState(this.windSpeed, this.meta);
    }
    this.activeStage = clamp(this.activeStage, 0, Math.max(0, this.stages.length - 1));
    this.syncLabels();
    this.setStage(this.activeStage, { focus: false });
    this.updateLabels();
    this.applyHighlights();
  }

  syncLabels() {
    for (const [key, label] of this.labels) {
      if (this.partContent.has(key)) continue;
      label.object.removeFromParent();
      label.element.remove();
      this.labels.delete(key);
    }
    for (const part of this.partContent.values()) {
      const registryPart = this.model.parts.get(part.key);
      if (!registryPart?.labelAnchor) continue;
      let label = this.labels.get(part.key);
      if (!label) {
        const { element, name, en } = makeLabelElement(part);
        element.addEventListener("pointerdown", (event) => event.stopPropagation());
        element.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          this.selectPart(part.key);
        });
        const object = new CSS2DObject(element);
        object.position.set(0, 0, 0);
        object.visible = false;
        registryPart.labelAnchor.add(object);
        const body = element.querySelector(".wfv-label-body");
        label = { object, element, body, name, en, desiredVisible: false, width: 92 };
        this.labels.set(part.key, label);
      }
      label.name.textContent = part.name;
      label.en.textContent = part.enName || part.category || "";
      label.element.dataset.key = part.key;
      label.element.dataset.category = part.category || "";
      label.element.setAttribute("aria-label", `查看${part.name}说明`);
    }
  }

  updateLabels() {
    const stage = this.stages[this.activeStage];
    const stageParts = new Set(stage?.parts || []);
    const exploded = this.explode > 0.45;
    for (const [key, label] of this.labels) {
      const isStage = stageParts.has(key);
      const isSelected = key === this.selectedKey;
      const isHovered = key === this.hoveredKey;
      const visible = this.showLabels && (isSelected || isHovered || isStage || exploded);
      label.desiredVisible = visible;
      if (!exploded) label.object.visible = visible;
      label.element.classList.toggle("is-stage", isStage);
      label.element.classList.toggle("is-selected", isSelected);
      label.element.classList.toggle("is-hovered", isHovered);
      label.element.classList.toggle("is-context", !isStage && !isSelected && !isHovered);
    }
    if (exploded) this.layoutLabels();
  }

  layoutLabels() {
    const width = this.renderer.domElement.clientWidth;
    const height = this.renderer.domElement.clientHeight;
    this.camera.updateMatrixWorld();
    const stageParts = new Set(this.stages[this.activeStage]?.parts || []);
    const entries = [];
    const world = new THREE.Vector3();
    for (const [key, label] of this.labels) {
      if (!label.desiredVisible) {
        label.object.visible = false;
        continue;
      }
      label.object.getWorldPosition(world);
      world.project(this.camera);
      const x = (world.x * 0.5 + 0.5) * width;
      const y = (-world.y * 0.5 + 0.5) * height;
      if (world.z > 1 || x < -24 || x > width + 24 || y < -24 || y > height + 24) {
        label.object.visible = false;
        continue;
      }
      const part = this.model.parts.get(key);
      const priority = key === this.selectedKey ? 0 : key === this.hoveredKey ? 1 : stageParts.has(key) ? 2 : 3;
      entries.push({ label, x, y, priority, radius: part?.radius || 0 });
    }
    entries.sort((a, b) => a.priority - b.priority || b.radius - a.radius);
    const placed = [];
    for (const entry of entries) {
      const boxWidth = Math.max(74, Math.min(160, entry.label.name.textContent.length * 9 + 44));
      const rect = {
        left: entry.x - 4,
        right: entry.x + boxWidth,
        top: entry.y - 12,
        bottom: entry.y + 12
      };
      const overlap = placed.some(
        (other) => rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top
      );
      entry.label.object.visible = !overlap;
      if (!overlap) placed.push(rect);
    }
  }

  applyHighlights() {
    const stage = this.stages[this.activeStage];
    const accent = new THREE.Color(stage?.accent || "#62e0bd");
    const highlight = new THREE.Color(0xa4f7db);
    const stageParts = new Set(stage?.parts || []);
    for (const [key, part] of this.model.parts) {
      let mode = 0;
      if (key === this.selectedKey) mode = 3;
      else if (key === this.hoveredKey) mode = 2;
      else if (stageParts.has(key)) mode = 1;
      for (const material of part.materials) {
        if (!material.emissive || material.userData.decal) continue;
        const baseEmissive = material.userData.baseEmissive;
        const baseIntensity = material.userData.baseEmissiveIntensity ?? 0;
        if (mode === 3) {
          material.emissive.copy(highlight);
          material.emissiveIntensity = 0.22;
        } else if (mode === 2) {
          material.emissive.copy(highlight);
          material.emissiveIntensity = 0.16;
        } else if (mode === 1) {
          material.emissive.copy(accent);
          material.emissiveIntensity = Math.max(baseIntensity, 0.032);
        } else if (baseEmissive) {
          material.emissive.copy(baseEmissive);
          material.emissiveIntensity = baseIntensity;
        } else {
          material.emissive.setRGB(0, 0, 0);
          material.emissiveIntensity = 0;
        }
      }
    }
    if (this.stageRing) this.stageRing.material.color.set("#62e0bd");
  }

  setStage(index, { focus = true, duration = 1100 } = {}) {
    if (!this.stages.length) return;
    this.activeStage = clamp(index, 0, this.stages.length - 1);
    this.model.flows.setStage(this.activeStage);
    this.applyHighlights();
    this.updateLabels();
    const focusInfo = this.computeStageFocus(this.activeStage);
    if (this.stageRing) {
      this.stageRing.visible = true;
      if (this.activeStage === 0) {
        this.stageRing.position.set(-9, 0.035, 0);
        this.stageRingTarget = 4.4;
      } else {
        this.stageRing.position.set(focusInfo.center.x, 0.035, focusInfo.center.z);
        this.stageRingTarget = clamp(focusInfo.radius * 1.08, 1.2, 6.4);
      }
    }
    if (focus) this.focusStage(this.activeStage, { duration });
  }

  computeStageFocus(index = this.activeStage) {
    const stage = this.stages[index];
    const box = new THREE.Box3();
    const keys = stage?.parts || [];
    for (const key of keys) {
      const part = this.model.parts.get(key);
      if (!part) continue;
      for (const entry of part.objects) {
        box.expandByObject(entry.object);
      }
    }
    if (box.isEmpty()) {
      const point = new THREE.Vector3(-9, 5, 0);
      box.setFromCenterAndSize(point, new THREE.Vector3(8, 8, 8));
    }
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(1, size.length() * 0.5);
    return { center, radius, box };
  }

  getPartBox(key) {
    const part = this.model.parts.get(key);
    const box = new THREE.Box3();
    if (!part) return box;
    for (const entry of part.objects) {
      entry.object.traverse((child) => {
        if (child.isMesh && !child.userData.noPick) box.expandByObject(child);
      });
    }
    return box;
  }

  getFitDistance(radius, padding = 1.16, min = 4.8, max = 92) {
    const verticalFov = THREE.MathUtils.degToRad(this.camera.fov);
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * this.camera.aspect);
    const fitFov = Math.min(verticalFov, horizontalFov);
    return clamp((radius / Math.sin(fitFov / 2)) * padding, min, max);
  }

  focusStage(index = this.activeStage, { instant = false, duration = 1000 } = {}) {
    if (!this.stages.length) return;
    const stageIndex = clamp(index, 0, this.stages.length - 1);
    let center;
    let radius;
    let direction;
    if (stageIndex === 0) {
      if (this.camera.aspect < 0.85) {
        center = new THREE.Vector3(-8.5, 5.8, 0.8);
        radius = 8.2;
        direction = new THREE.Vector3(0.55, 0.32, 0.96).normalize();
      } else {
        center = new THREE.Vector3(0, 5.6, 1.2);
        radius = 13.2;
        direction = new THREE.Vector3(0.62, 0.3, 0.96).normalize();
      }
    } else if (stageIndex === 4) {
      center = new THREE.Vector3(-9.2, 2.4, 3.1);
      radius = 4.9;
      direction = new THREE.Vector3(0.55, 0.34, 0.95).normalize();
    } else if (stageIndex === 5) {
      center = new THREE.Vector3(8.4, 2.15, 2.0);
      radius = 5.4;
      direction = new THREE.Vector3(0.18, 0.32, 1.0).normalize();
    } else {
      const focus = this.computeStageFocus(stageIndex);
      center = focus.center;
      radius = focus.radius;
      direction = STAGE_DIRECTIONS[stageIndex] || STAGE_DIRECTIONS[0];
    }
    const padding = stageIndex === 2 || stageIndex === 3 ? 1.32 : 1.16;
    const distance = this.getFitDistance(radius, padding);
    const target = center.clone();
    target.y = Math.max(target.y, 0.8);
    const position = target.clone().addScaledVector(direction, distance);
    if (instant) {
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    this.tweenCamera(position, target, duration);
  }

  focusPart(key, { instant = false, duration = 900, margin = 1.45 } = {}) {
    const box = this.getPartBox(key);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(0.5, box.getSize(new THREE.Vector3()).length() * 0.5);
    const distance = this.getFitDistance(radius, margin, 3.2, 48);
    const direction = this.camera.position.clone().sub(this.controls.target).normalize();
    if (!Number.isFinite(direction.x) || direction.length() < 0.1) direction.set(0.7, 0.4, 0.9).normalize();
    direction.y = Math.max(direction.y, 0.22);
    direction.normalize();
    const target = center.clone();
    target.y = Math.max(target.y, 0.5);
    const position = target.clone().addScaledVector(direction, distance);
    if (instant) {
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    this.tweenCamera(position, target, duration);
  }

  fitAll({ instant = false, duration = 1000 } = {}) {
    const box = new THREE.Box3();
    for (const part of this.model.parts.values()) {
      for (const entry of part.objects) box.expandByObject(entry.object);
    }
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(1, box.getSize(new THREE.Vector3()).length() * 0.5);
    const distance = this.getFitDistance(radius, 1.1, 12, 92);
    const target = center.clone();
    target.y = Math.max(target.y, 2);
    const direction = new THREE.Vector3(0.62, 0.38, 0.92).normalize();
    const position = target.clone().addScaledVector(direction, distance);
    if (instant) {
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    this.tweenCamera(position, target, duration);
  }

  focusExploded({ instant = false, duration = 1100 } = {}) {
    const keys = [
      "foundation",
      "tower",
      "yaw-system",
      "nacelle",
      "bedplate",
      "main-shaft",
      "main-bearing",
      "gearbox",
      "brake",
      "generator",
      "anemometer",
      "tower-cable",
      "converter",
      "blades",
      "hub",
      "pitch-system",
      "box-transformer"
    ];
    const box = new THREE.Box3();
    for (const key of keys) {
      const part = this.model.parts.get(key);
      if (!part) continue;
      for (const entry of part.objects) box.expandByObject(entry.object);
    }
    if (box.isEmpty()) {
      this.focusStage(0, { instant, duration });
      return;
    }
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(5.4, size.length() * 0.42);
    const target = new THREE.Vector3(center.x, Math.max(center.y, 6.2), center.z);
    const direction = new THREE.Vector3(0.66, 0.35, 0.96).normalize();
    const distance = this.getFitDistance(radius, 1.18, 12, 60);
    const position = target.clone().addScaledVector(direction, distance);
    if (instant) {
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    this.tweenCamera(position, target, duration);
  }

  resetView({ instant = false } = {}) {
    if (instant) {
      this.camera.position.copy(DEFAULT_POSITION);
      this.controls.target.copy(DEFAULT_TARGET);
      this.controls.update();
      return;
    }
    this.tweenCamera(DEFAULT_POSITION.clone(), DEFAULT_TARGET.clone(), 900);
  }

  tweenCamera(position, target, duration = 900) {
    this.tween = {
      from: this.camera.position.clone(),
      to: position.clone(),
      fromTarget: this.controls.target.clone(),
      toTarget: target.clone(),
      start: performance.now(),
      duration
    };
  }

  selectPart(key) {
    if (key === this.selectedKey) {
      this.callbacks.onSelect?.(key);
      return;
    }
    if (this.detailKey) this.resetDetail();
    this.selectedKey = key;
    this.applyHighlights();
    this.updateLabels();
    this.callbacks.onSelect?.(key);
  }

  applyDetail(key, value) {
    for (const entry of this.detailObjects || []) {
      const active = entry.detail.key === key;
      const span = Math.max(0.001, entry.detail.end - entry.detail.start);
      const local = active ? clamp((value - entry.detail.start) / span, 0, 1) : 0;
      const eased = easeInOutCubic(local);
      entry.object.position.copy(entry.basePosition).addScaledVector(entry.detail.offset, eased);
      entry.object.rotation.set(
        entry.baseRotation.x + entry.detail.rotate.x * eased,
        entry.baseRotation.y + entry.detail.rotate.y * eased,
        entry.baseRotation.z + entry.detail.rotate.z * eased,
        entry.baseRotation.order
      );
      for (const shell of entry.shellMaterials) {
        const fade = 1 - 0.84 * eased;
        const transparent = shell.transparent || eased > 0.001;
        const depthWrite = eased > 0.01 ? false : shell.depthWrite;
        shell.material.opacity = shell.opacity * fade;
        if (shell.material.transparent !== transparent) {
          shell.material.transparent = transparent;
          shell.material.needsUpdate = true;
        }
        shell.material.depthWrite = depthWrite;
      }
    }
  }

  emitDetail() {
    this.callbacks.onDetailProgress?.({
      key: this.detailKey,
      progress: this.detailValue,
      playing: this.detailPlaying
    });
  }

  playDetail(key, { duration = 2800, margin = 2.1, from = 0 } = {}) {
    if (!key) return;
    const start = clamp(Number(from) || 0, 0, 1);
    this.detailKey = key;
    this.detailValue = start;
    this.detailDuration = Math.max(600, Number(duration) || 2800);
    this.detailPlaying = start < 1;
    this.detailStart = performance.now() - start * this.detailDuration;
    this.lastDetailEmit = 0;
    this.applyDetail(key, start);
    this.focusPart(key, { margin, duration: 900 });
    this.emitDetail();
  }

  pauseDetail() {
    if (!this.detailPlaying) return;
    this.detailPlaying = false;
    this.emitDetail();
  }

  setDetailProgress(key, value) {
    this.detailKey = key;
    this.detailValue = clamp(Number(value) || 0, 0, 1);
    this.detailPlaying = false;
    this.applyDetail(key, this.detailValue);
    this.emitDetail();
  }

  resetDetail() {
    this.detailPlaying = false;
    this.detailValue = 0;
    this.detailKey = null;
    this.applyDetail(null, 0);
    this.emitDetail();
  }

  setHovered(key) {
    if (key === this.hoveredKey) return;
    this.hoveredKey = key;
    this.applyHighlights();
    this.updateLabels();
    this.callbacks.onHover?.(key);
  }

  handlePointerDown(event) {
    this.pointerDown = { x: event.clientX, y: event.clientY, time: performance.now() };
  }

  handlePointerUp(event) {
    if (!this.pointerDown) return;
    const moved = Math.hypot(event.clientX - this.pointerDown.x, event.clientY - this.pointerDown.y);
    const elapsed = performance.now() - this.pointerDown.time;
    this.pointerDown = null;
    if (moved > 7 || elapsed > 700) return;
    const hit = this.pick(event);
    this.selectPart(hit?.object?.userData?.partKey || null);
  }

  handlePointerMove(event) {
    if (event.pointerType && event.pointerType !== "mouse") return;
    if (event.buttons) {
      this.setHovered(null);
      this.hideTooltip();
      return;
    }
    const now = performance.now();
    if (now - this.lastHoverAt < 45) {
      this.updateTooltipPosition(event);
      return;
    }
    this.lastHoverAt = now;
    const hit = this.pick(event);
    const key = hit?.object?.userData?.partKey || null;
    this.setHovered(key);
    if (key) {
      this.showTooltip(key, event);
      this.renderer.domElement.style.cursor = "pointer";
    } else {
      this.hideTooltip();
      this.renderer.domElement.style.cursor = "grab";
    }
  }

  handlePointerLeave() {
    this.setHovered(null);
    this.hideTooltip();
    this.renderer.domElement.style.cursor = "grab";
  }

  pick(event) {
    if (!this.pickables?.length) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    if (!hits.length) return null;
    if (!this.cutaway) return hits[0];
    const internal = hits.find((hit) => (hit.object.userData.pickPriority ?? 1) > 0);
    return internal || hits[0];
  }

  showTooltip(key, event) {
    const part = this.partContent.get(key);
    if (!part) {
      this.hideTooltip();
      return;
    }
    this.tooltip.replaceChildren();
    const category = document.createElement("span");
    category.textContent = part.category || "部件";
    const name = document.createElement("strong");
    name.textContent = part.name;
    const hint = document.createElement("em");
    hint.textContent = "点击查看说明";
    this.tooltip.append(category, name, hint);
    this.tooltip.style.display = "flex";
    this.updateTooltipPosition(event);
  }

  updateTooltipPosition(event) {
    if (this.tooltip.style.display === "none") return;
    const rect = this.host.getBoundingClientRect();
    const x = Math.min(Math.max(event.clientX - rect.left + 16, 8), rect.width - 190);
    const y = Math.min(Math.max(event.clientY - rect.top + 14, 8), rect.height - 90);
    this.tooltip.style.transform = `translate(${x}px, ${y}px)`;
  }

  hideTooltip() {
    this.tooltip.style.display = "none";
  }

  setWindSpeed(speed) {
    this.windSpeed = clamp(Number(speed) || 0, 0, 30);
    this.windState = computeWindState(this.windSpeed, this.meta);
  }

  setYaw(degrees) {
    this.yawTarget = (clamp(Number(degrees) || 0, -60, 60) * Math.PI) / 180;
  }

  setPitch(degrees) {
    if (degrees === null || degrees === undefined || degrees === "") {
      this.pitchOverride = null;
      return;
    }
    this.pitchOverride = clamp(Number(degrees) || 0, 0, 30);
  }

  setGearRatio(ratio) {
    this.gearRatio = clamp(Number(ratio) || 100, 60, 140) / 100;
  }

  setExploded(value) {
    this.explodeTarget = clamp(Number(value) || 0, 0, 1);
  }

  setCutaway(value) {
    this.cutaway = Boolean(value);
    this.applyCutaway();
    this.applyDecalVisibility();
  }

  applyDecalVisibility() {
    const visible = !this.cutaway;
    for (const mesh of this.decalMeshes || []) mesh.visible = visible;
  }

  applyCutaway() {
    for (const entry of this.ghostMaterials) {
      entry.target = this.cutaway ? entry.min : entry.max;
    }
  }

  setPlaying(value) {
    this.playing = Boolean(value);
    this.model.flows.setPlaying(this.playing);
  }

  setFlows(value) {
    this.showFlows = Boolean(value);
    this.model.flows.setVisible(this.showFlows);
  }

  setLabels(value) {
    this.showLabels = Boolean(value);
    this.updateLabels();
  }

  setAutoRotate(value) {
    this.autoRotate = Boolean(value);
    this.controls.autoRotate = this.autoRotate;
  }

  setBloom(value) {
    this.bloomEnabled = Boolean(value);
    if (this.bloomEnabled) this.ensureComposer();
  }

  handleResize() {
    if (!this.renderer || !this.camera) return;
    const width = Math.max(this.host.clientWidth, 320);
    const height = Math.max(this.host.clientHeight, 280);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.labelRenderer?.setSize(width, height);
    this.composer?.setSize(width, height);
  }

  animate() {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (dt <= 0) return;
    this.elapsed += dt;
    if (document.hidden) return;

    const state = this.windState;
    const turbine = this.model.turbine;

    this.explode = damp(this.explode, this.explodeTarget, 6.5, dt);
    if (Math.abs(this.explode - this.explodeTarget) < 0.0015) this.explode = this.explodeTarget;
    const explodeEased = this.explode * this.explode * (3 - 2 * this.explode);

    for (const part of this.model.parts.values()) {
      for (const entry of part.objects) {
        entry.object.position.copy(entry.base).addScaledVector(entry.explode, explodeEased);
      }
    }
    for (const entry of turbine.frameExplode) {
      entry.object.position.copy(entry.base).addScaledVector(entry.offset, explodeEased);
    }

    if (this.detailPlaying && this.detailKey) {
      const elapsed = (performance.now() - this.detailStart) / this.detailDuration;
      const t = clamp(elapsed, 0, 1);
      this.detailValue = easeInOutCubic(t);
      this.applyDetail(this.detailKey, this.detailValue);
      const now = performance.now();
      if (t >= 1) {
        this.detailValue = 1;
        this.detailPlaying = false;
      }
      if (now - this.lastDetailEmit > 80 || t >= 1) {
        this.emitDetail();
        this.lastDetailEmit = now;
      }
    }
    if (this.detailKey) {
      for (const spinner of this.detailSpinners) {
        if (spinner.key !== this.detailKey) continue;
        spinner.object.rotation[spinner.axis] += spinner.speed * dt * (0.2 + this.detailValue);
      }
    }

    const labelExploded = this.explode > 0.45;
    if (labelExploded !== this.labelExploded) {
      this.labelExploded = labelExploded;
      this.updateLabels();
    }

    const rotorSpeed = state.rpm > 0 ? (state.rpm * Math.PI) / 30 : 0.16;
    turbine.rotorPivot.rotation.z += rotorSpeed * dt * (1 - explodeEased * 0.92);
    this.yaw = damp(this.yaw, this.yawTarget, 2.8, dt);
    if (turbine.yawPivot) turbine.yawPivot.rotation.y = this.yaw;
    const targetPitch = ((this.pitchOverride ?? state.pitch) * Math.PI) / 180;
    this.pitch = damp(this.pitch, targetPitch, 3.2, dt);
    for (const group of turbine.bladeGroups) {
      group.blade.rotation.y = this.pitch;
    }

    const gearFactor = Math.max(0, state.rpm / 12) * (1 - explodeEased) * this.gearRatio;
    for (const gear of turbine.animated.gears) {
      gear.mesh.rotation.z += gear.speed * dt * gearFactor;
    }
    turbine.animated.anemometerCups.rotation.y += dt * (1.6 + this.windSpeed * 0.45);
    for (const blinker of turbine.animated.blinkers) {
      const pulse = Math.sin(this.elapsed * 2.3 + blinker.phase) > 0.4;
      blinker.mesh.material.emissiveIntensity = pulse ? 2.9 : 0.18;
    }

    for (const entry of this.ghostMaterials) {
      entry.material.opacity = damp(entry.material.opacity, entry.target, 7, dt);
      entry.material.depthWrite = entry.material.opacity > 0.7;
    }

    if (this.stageRing?.visible) {
      const scale = damp(this.stageRing.scale.x, this.stageRingTarget, 3.5, dt);
      this.stageRing.scale.setScalar(scale);
      this.stageRing.rotation.z += dt * 0.06;
      this.stageRing.material.opacity = 0.045 + Math.sin(this.elapsed * 1.7) * 0.018 + (this.explode > 0.4 ? 0.025 : 0);
    }

    if (this.tween) {
      const elapsed = performance.now() - this.tween.start;
      const t = clamp(elapsed / this.tween.duration, 0, 1);
      const progress = easeInOutCubic(t);
      this.camera.position.lerpVectors(this.tween.from, this.tween.to, progress);
      this.controls.target.lerpVectors(this.tween.fromTarget, this.tween.toTarget, progress);
      if (t >= 1) this.tween = null;
    }

    this.controls.autoRotate = this.autoRotate;
    this.controls.update();
    this.controls.target.x = clamp(this.controls.target.x, -35, 45);
    this.controls.target.y = clamp(this.controls.target.y, 0.25, 18);
    this.controls.target.z = clamp(this.controls.target.z, -30, 28);

    this.model.environment.update(dt, this.elapsed, this.windSpeed, this.stages[this.activeStage]?.key);
    this.model.flows.update(dt, this.elapsed, this.windSpeed);

    if (this.explode > 0.45) {
      this.labelTimer += dt;
      if (this.labelTimer > 0.18) {
        this.labelTimer = 0;
        this.layoutLabels();
      }
    }

    if (this.bloomEnabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.labelRenderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver?.disconnect();
    window.removeEventListener("resize", this.handleResize);
    this.renderer?.domElement?.removeEventListener("pointermove", this.handlePointerMove);
    this.renderer?.domElement?.removeEventListener("pointerdown", this.handlePointerDown);
    this.renderer?.domElement?.removeEventListener("pointerup", this.handlePointerUp);
    this.renderer?.domElement?.removeEventListener("pointerleave", this.handlePointerLeave);
    this.controls?.dispose();
    this.model?.flows?.dispose();
    this.tooltip?.remove();
    this.labelRenderer?.domElement?.remove();
    this.scene?.traverse((object) => {
      object.geometry?.dispose?.();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        for (const key of ["map", "normalMap", "emissiveMap", "alphaMap", "roughnessMap", "metalnessMap"]) {
          material[key]?.dispose?.();
        }
        material.dispose?.();
      }
    });
    this.composer?.dispose?.();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
      this.renderer.domElement.remove();
    }
    this.scene = null;
    this.model = null;
    this.labels.clear();
  }
}

