import * as THREE from "three";
import { COLORS } from "./palette.js";
import { radialTexture } from "./geometry.js";

const dotTexture = radialTexture(64, [
  [0, "rgba(255,255,255,1)"],
  [0.25, "rgba(255,255,255,0.9)"],
  [0.6, "rgba(255,255,255,0.25)"],
  [1, "rgba(255,255,255,0)"]
]);

class FlowStream {
  constructor({ points, count, color, size, speed, lineOpacity = 0.2, jitter = 0.09, stages = [] }) {
    this.curve = new THREE.CatmullRomCurve3(points.map((point) => (point.isVector3 ? point.clone() : new THREE.Vector3(...point))));
    this.samples = this.curve.getSpacedPoints(260);
    this.speed = speed;
    this.jitter = jitter;
    this.stages = stages;
    this.opacity = 0.05;
    this.targetOpacity = 0.05;
    this.progress = 0;
    this.temp = new THREE.Vector3();

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    this.offsets = new Float32Array(count);
    this.seeds = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      this.offsets[index] = Math.random();
      this.seeds[index * 3] = (Math.random() - 0.5) * 2;
      this.seeds[index * 3 + 1] = (Math.random() - 0.5) * 2;
      this.seeds[index * 3 + 2] = (Math.random() - 0.5) * 2;
    }
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.geometry = geometry;
    this.count = count;

    this.material = new THREE.PointsMaterial({
      map: dotTexture,
      color,
      size,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;

    this.lineMaterial = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(this.samples), this.lineMaterial);
    this.line.frustumCulled = false;

    this.group = new THREE.Group();
    this.group.add(this.line, this.points);
  }

  setStage(index) {
    if (this.stages.includes(index)) this.targetOpacity = 0.95;
    else if (this.stages.some((stage) => Math.abs(stage - index) === 1)) this.targetOpacity = 0.2;
    else this.targetOpacity = 0.045;
  }

  update(dt, elapsed, speedFactor, visible) {
    const damping = Math.min(1, dt * 3.2);
    this.opacity += ((visible ? this.targetOpacity : 0) - this.opacity) * damping;
    this.material.opacity = this.opacity;
    this.lineMaterial.opacity = this.opacity * 0.32;
    this.group.visible = this.opacity > 0.01;
    if (!this.group.visible) return;
    this.progress = (this.progress + dt * this.speed * speedFactor) % 1;
    const length = this.samples.length - 1;
    const positions = this.geometry.attributes.position.array;
    for (let index = 0; index < this.count; index += 1) {
      const u = (this.offsets[index] + this.progress) % 1;
      const raw = u * length;
      const base = Math.floor(raw);
      const t = raw - base;
      const a = this.samples[base];
      const b = this.samples[Math.min(base + 1, length)];
      this.temp.copy(a).lerp(b, t);
      const wobble = Math.sin(elapsed * 2.1 + index * 1.7) * this.jitter;
      positions[index * 3] = this.temp.x + this.seeds[index * 3] * this.jitter + wobble * 0.4;
      positions[index * 3 + 1] = this.temp.y + this.seeds[index * 3 + 1] * this.jitter + wobble;
      positions[index * 3 + 2] = this.temp.z + this.seeds[index * 3 + 2] * this.jitter;
    }
    this.geometry.attributes.position.needsUpdate = true;
  }

  dispose() {
    this.group.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
    this.line.geometry.dispose();
    this.lineMaterial.dispose();
  }
}

function windCurves() {
  const center = new THREE.Vector3(-9, 8.18, 2.05);
  const offsets = [
    [-2.5, 1.4],
    [-1.2, 0.3],
    [0, 0],
    [1.4, 0.5],
    [2.3, 1.2]
  ];
  return offsets.map(([offsetX, offsetY]) => {
    const points = [];
    for (let index = 0; index <= 8; index += 1) {
      const t = index / 8;
      const spread = (1 - t) * 8 + 0.4;
      points.push(
        new THREE.Vector3(
          center.x + offsetX * (0.4 + spread * 0.35),
          center.y + offsetY * (0.35 + spread * 0.4),
          center.z + 20 - t * 17.8
        )
      );
    }
    return points;
  });
}

function mechanicalPath() {
  return [
    [-9, 8.18, 2.05],
    [-9, 8.18, 1.55],
    [-9, 8.18, 0.9],
    [-9, 8.18, 0.32],
    [-9, 8.18, -0.5],
    [-9, 8.18, -1.48]
  ];
}

function lowVoltagePath() {
  return [
    [-9, 8.18, -1.45],
    [-9, 8.0, -0.7],
    [-9, 7.72, -0.08],
    [-8.53, 7.55, 0.06],
    [-8.53, 5.4, 0.06],
    [-8.53, 2.4, 0.06],
    [-8.53, 0.6, 0.08],
    [-8.85, 0.35, 0.34],
    [-9.6, 0.3, 1.1],
    [-10.6, 0.32, 2.3],
    [-11.7, 0.68, 3.15],
    [-10.7, 0.38, 3.6],
    [-9.1, 0.36, 4.2],
    [-6.9, 0.58, 4.9]
  ];
}

function collectorPath() {
  return [
    [-5.8, 0.5, 4.85],
    [-4.6, 0.4, 5.02],
    [-3.2, 0.34, 5.24],
    [-1.6, 0.3, 5.42],
    [0.4, 0.28, 5.55],
    [2.2, 0.24, 5.38],
    [3.8, 0.22, 5.16],
    [5.2, 0.24, 4.95],
    [6.3, 0.35, 4.5],
    [6.9, 0.55, 3.95],
    [7.4, 1.45, 2.5]
  ];
}

function highVoltagePath(transmission) {
  const curves = transmission?.curves || [];
  const phase = 0;
  const chain = [];
  const picks = curves[phase] ? [curves[phase], curves[phase + 3], curves[phase + 6]] : [];
  for (const entry of picks) {
    if (!entry) continue;
    for (const point of entry.points) {
      if (chain.length && point.distanceTo(chain[chain.length - 1]) < 0.25) continue;
      chain.push(point.clone());
    }
  }
  if (chain.length < 2) {
    return [
      [7.4, 2.9, 2.5],
      [12, 4.55, 1.5],
      [22, 7.05, -3.2],
      [34, 5.2, -14.7],
      [39, 7.8, -21]
    ];
  }
  return chain;
}

export function createEnergyFlows(scene, plant) {
  const streams = [];
  for (const points of windCurves()) {
    const stream = new FlowStream({
      points,
      count: window.innerWidth < 820 ? 10 : 18,
      color: COLORS.cyanBright,
      size: 0.11,
      speed: 0.11,
      jitter: 0.16,
      stages: [0]
    });
    scene.add(stream.group);
    streams.push(stream);
  }

  const definitions = [
    {
      key: "mechanical",
      points: mechanicalPath(),
      count: window.innerWidth < 820 ? 26 : 48,
      color: 0x7fe9ff,
      size: 0.13,
      speed: 0.22,
      jitter: 0.035,
      stages: [1, 2, 3]
    },
    {
      key: "low-voltage",
      points: lowVoltagePath(),
      count: window.innerWidth < 820 ? 34 : 64,
      color: COLORS.amber,
      size: 0.12,
      speed: 0.13,
      jitter: 0.05,
      stages: [3, 4]
    },
    {
      key: "collector",
      points: collectorPath(),
      count: window.innerWidth < 820 ? 30 : 58,
      color: 0xffd28a,
      size: 0.12,
      speed: 0.1,
      jitter: 0.06,
      stages: [4, 5]
    },
    {
      key: "high-voltage",
      points: highVoltagePath(plant.transmission),
      count: window.innerWidth < 820 ? 34 : 78,
      color: COLORS.greenGlow,
      size: 0.13,
      speed: 0.075,
      jitter: 0.06,
      stages: [5, 6]
    }
  ];

  const named = {};
  for (const definition of definitions) {
    const stream = new FlowStream(definition);
    scene.add(stream.group);
    streams.push(stream);
    named[definition.key] = stream;
  }

  let activeStage = 0;
  let visible = true;
  let playing = true;

  function setStage(index) {
    activeStage = index;
    streams.forEach((stream) => stream.setStage(index));
  }

  function update(dt, elapsed, windSpeed) {
    const speedFactor = playing ? Math.min(1.8, Math.max(0.25, windSpeed / 9.5)) : 0;
    streams.forEach((stream, index) => {
      const windBoost = index < 5 ? 0.8 + windSpeed / 18 : 1;
      stream.update(dt, elapsed, speedFactor * windBoost, visible);
    });
  }

  function dispose() {
    streams.forEach((stream) => stream.dispose());
    streams.length = 0;
  }

  setStage(0);

  return {
    setStage,
    update,
    dispose,
    streams,
    named,
    setVisible(value) {
      visible = value;
    },
    setPlaying(value) {
      playing = value;
    }
  };
}
