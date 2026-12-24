import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const UP = new THREE.Vector3(0, 1, 0);

export function roundedBoxGeometry(width, height, depth, radius = 0.1) {
  return new RoundedBoxGeometry(width, height, depth, 4, Math.min(radius, Math.min(width, height, depth) * 0.45));
}

export function createCanvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function radialTexture(size = 128, stops = [[0, "rgba(255,255,255,1)"], [0.28, "rgba(255,255,255,0.85)"], [1, "rgba(255,255,255,0)"]]) {
  return createCanvasTexture(size, size, (ctx, w, h) => {
    const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });
}

export function textTexture({
  title,
  subtitle = "",
  width = 1024,
  height = 256,
  color = "#eafff6",
  accent = "#62e0bd",
  align = "center",
  background = null
} = {}) {
  return createCanvasTexture(width, height, (ctx, w, h) => {
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
    }
    const x = align === "left" ? 54 : w / 2;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = accent;
    ctx.fillRect(align === "left" ? 54 : w / 2 - 90, h * 0.2, 180, 5);
    ctx.fillStyle = color;
    ctx.font = `700 ${Math.round(h * 0.42)}px "Arial Narrow", "Microsoft YaHei", sans-serif`;
    ctx.fillText(title, x, h * 0.53);
    if (subtitle) {
      ctx.fillStyle = "rgba(210,240,226,0.72)";
      ctx.font = `500 ${Math.round(h * 0.12)}px "Microsoft YaHei", Arial, sans-serif`;
      ctx.fillText(subtitle, x, h * 0.79);
    }
  });
}

export function signTexture(title, subtitle = "", color = "#f0b94f") {
  return createCanvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#17241e";
    ctx.fillRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = color;
    ctx.fillRect(18, 18, w - 36, 12);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.font = '700 72px "Microsoft YaHei", Arial, sans-serif';
    ctx.fillText(title, w / 2, h * 0.42);
    ctx.fillStyle = "#f4f8f2";
    ctx.font = '500 36px "Microsoft YaHei", Arial, sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.68);
  });
}

export function beamGeometry(start, end, radius, radialSegments = 5) {
  const from = start.isVector3 ? start : new THREE.Vector3(...start);
  const to = end.isVector3 ? end : new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(to, from);
  const length = direction.length();
  if (length < 1e-4) return null;
  const geometry = new THREE.CylinderGeometry(radius, radius, length, radialSegments, 1, false);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, direction.clone().normalize());
  const midpoint = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
  geometry.applyMatrix4(new THREE.Matrix4().compose(midpoint, quaternion, new THREE.Vector3(1, 1, 1)));
  return geometry;
}

export function mergeBeams(beams, material, radialSegments = 5) {
  const geometries = [];
  for (const beam of beams) {
    const geometry = beamGeometry(beam[0], beam[1], beam[2], radialSegments);
    if (geometry) geometries.push(geometry);
  }
  if (!geometries.length) return new THREE.Group();
  const merged = mergeGeometries(geometries, false);
  geometries.forEach((geometry) => geometry.dispose());
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function mergeMeshGeometries(geometries, material) {
  const valid = geometries.filter(Boolean);
  if (!valid.length) return new THREE.Group();
  const merged = mergeGeometries(valid, false);
  valid.forEach((geometry) => geometry.dispose());
  return new THREE.Mesh(merged, material);
}

export function tubeGeometry(points, radius, tubularSegments = 64, radialSegments = 6, closed = false) {
  const vectors = points.map((point) => (point.isVector3 ? point : new THREE.Vector3(...point)));
  const curve = new THREE.CatmullRomCurve3(vectors, closed, "catmullrom", 0.35);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed);
}

export function saggingPoints(start, end, sag = 1, segments = 14) {
  const from = start.isVector3 ? start : new THREE.Vector3(...start);
  const to = end.isVector3 ? end : new THREE.Vector3(...end);
  const points = [];
  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const point = from.clone().lerp(to, t);
    point.y -= Math.sin(Math.PI * t) * sag;
    points.push(point);
  }
  return points;
}

export function createGearGeometry(radius, teeth, thickness, bore = radius * 0.24) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const root = radius * 0.84;
  const tip = radius;
  let first = true;
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const start = tooth * step;
    const points = [
      [root, start],
      [root, start + step * 0.14],
      [tip, start + step * 0.22],
      [tip, start + step * 0.46],
      [root, start + step * 0.54],
      [root, start + step * 0.94]
    ];
    for (const [distance, angle] of points) {
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      if (first) {
        shape.moveTo(x, y);
        first = false;
      } else {
        shape.lineTo(x, y);
      }
    }
  }
  shape.closePath();
  if (bore > 0.001) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, bore, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: thickness * 0.1,
    bevelThickness: thickness * 0.1,
    curveSegments: 3,
    steps: 1
  });
  geometry.translate(0, 0, -thickness / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/** 由翼型截面放样出带扭角与预弯的叶片几何体。 */
export function createBladeGeometry(length = 4.7, { sections = 24, airfoilPoints = 18 } = {}) {
  const ringSize = airfoilPoints * 2;
  const rings = [];

  for (let index = 0; index <= sections; index += 1) {
    const t = index / sections;
    const rootBlend = Math.max(0, 1 - t / 0.07);
    const chord = 0.15 + 0.64 * (1 - t) ** 0.9 + rootBlend * 0.16;
    const thicknessRatio = 0.29 - 0.16 * t;
    const twist = THREE.MathUtils.degToRad(20 * (1 - t) ** 1.7 + 1.2);
    const prebend = 0.16 * t * t;
    const loop = [];

    const airfoilPoint = (k) => {
      const x = 0.5 * (1 - Math.cos((Math.PI * k) / airfoilPoints));
      const yt = 5 * thicknessRatio * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
      const camberX = 0.35;
      const camber = 0.032 * (x < camberX ? (2 * camberX * x - x * x) / (camberX * camberX) : (1 - 2 * camberX + 2 * camberX * x - x * x) / ((1 - camberX) ** 2));
      return [x, camber, yt];
    };

    for (let k = 0; k <= airfoilPoints; k += 1) {
      const [x, camber, yt] = airfoilPoint(k);
      loop.push([x, camber + yt]);
    }
    for (let k = airfoilPoints - 1; k >= 1; k -= 1) {
      const [x, camber, yt] = airfoilPoint(k);
      loop.push([x, camber - yt]);
    }

    const ring = [];
    const cos = Math.cos(twist);
    const sin = Math.sin(twist);
    for (const [chordX, chordY] of loop) {
      const px = (chordX - 0.28) * chord + prebend;
      const pz = chordY * chord;
      ring.push(new THREE.Vector3(px * cos - pz * sin, t * length, px * sin + pz * cos));
    }
    rings.push(ring);
  }

  const positions = [];
  const indices = [];
  for (const ring of rings) {
    for (const point of ring) positions.push(point.x, point.y, point.z);
  }
  for (let section = 0; section < sections; section += 1) {
    for (let point = 0; point < ringSize; point += 1) {
      const next = (point + 1) % ringSize;
      const a = section * ringSize + point;
      const b = section * ringSize + next;
      const c = (section + 1) * ringSize + next;
      const d = (section + 1) * ringSize + point;
      indices.push(a, b, d, b, c, d);
    }
  }

  const tipCenter = new THREE.Vector3();
  const lastRing = rings[rings.length - 1];
  lastRing.forEach((point) => tipCenter.add(point));
  tipCenter.multiplyScalar(1 / lastRing.length);
  const tipIndex = positions.length / 3;
  positions.push(tipCenter.x, tipCenter.y, tipCenter.z);
  for (let point = 0; point < ringSize; point += 1) {
    const next = (point + 1) % ringSize;
    const a = sections * ringSize + point;
    const b = sections * ringSize + next;
    indices.push(a, b, tipIndex);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createBoltRing(radius, count, boltRadius, height, material, y = 0) {
  const group = new THREE.Group();
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(boltRadius, boltRadius, height, 8), material);
    bolt.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    bolt.castShadow = true;
    group.add(bolt);
  }
  return group;
}

export function markDetail(object, key, { offset = [0, 0, 0], rotate = [0, 0, 0], start = 0, end = 1, shell = false } = {}) {
  object.userData.detail = {
    key,
    offset: new THREE.Vector3(...offset),
    rotate: new THREE.Euler(...rotate),
    start,
    end
  };
  if (shell) object.userData.detailShell = true;
  return object;
}

export function disposeObject(object) {
  object.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (Array.isArray(child.material)) child.material.forEach((material) => material.dispose());
    else if (child.material) child.material.dispose();
  });
}

export function seededRandom(seed = 1) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
