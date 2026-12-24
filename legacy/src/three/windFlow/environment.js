import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COLORS } from "./palette.js";
import { createCanvasTexture, radialTexture, seededRandom } from "./geometry.js";

const smoothstep = (edge0, edge1, value) => {
  const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

export function terrainHeight(x, z) {
  const dx = (x + 2) / 31;
  const dz = (z - 1) / 23;
  const core = Math.sqrt(dx * dx + dz * dz);
  const blend = smoothstep(0.82, 1.72, core);
  const wave =
    Math.sin(x * 0.105 + z * 0.06) * 0.55 +
    Math.cos(x * 0.043 - z * 0.09) * 0.85 +
    Math.sin(x * 0.31 + z * 0.22) * 0.12;
  return -0.08 + wave * blend;
}

function createSky(scene) {
  const sunDirection = new THREE.Vector3(0.54, 0.105, -0.835).normalize();
  const uniforms = {
    uTop: { value: new THREE.Color(COLORS.skyTop) },
    uHorizon: { value: new THREE.Color(COLORS.skyHorizon) },
    uGround: { value: new THREE.Color(COLORS.skyGround) },
    uSunColor: { value: new THREE.Color(COLORS.sun) },
    uSunDirection: { value: sunDirection }
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunColor;
      uniform vec3 uSunDirection;
      varying vec3 vWorldPosition;
      void main() {
        vec3 direction = normalize(vWorldPosition - cameraPosition);
        float height = clamp(direction.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 color = mix(uHorizon, uTop, pow(height, 0.82));
        float below = smoothstep(0.0, 0.14, -direction.y);
        color = mix(color, uGround, below * 0.92);
        float sunDot = max(dot(direction, uSunDirection), 0.0);
        color += uSunColor * pow(sunDot, 140.0) * 2.4;
        color += uSunColor * pow(sunDot, 9.0) * 0.18;
        vec3 horizontal = normalize(vec3(direction.x, 0.0, direction.z));
        vec3 sunHorizontal = normalize(vec3(uSunDirection.x, 0.0, uSunDirection.z));
        float azimuth = max(dot(horizontal, sunHorizontal), 0.0);
        float horizonGlow = pow(1.0 - abs(direction.y), 11.0) * pow(azimuth, 4.0);
        color += vec3(0.58, 0.2, 0.045) * horizonGlow * 0.07;
        color += vec3(0.22, 0.08, 0.03) * pow(1.0 - abs(direction.y), 5.0) * pow(azimuth, 1.6) * 0.012;
        color += vec3(0.04, 0.1, 0.14) * pow(1.0 - abs(direction.y), 3.0) * 0.22;
        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), material);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  const glowTexture = radialTexture(256, [
    [0, "rgba(255,246,224,0.96)"],
    [0.14, "rgba(255,220,168,0.7)"],
    [0.42, "rgba(255,168,92,0.2)"],
    [1, "rgba(255,140,64,0)"]
  ]);
  const sun = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffd3a2,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    })
  );
  sun.position.copy(sunDirection).multiplyScalar(180);
  sun.scale.set(32, 32, 1);
  sun.renderOrder = -9;
  scene.add(sun);

  const starGeometry = new THREE.BufferGeometry();
  const starPositions = [];
  const random = seededRandom(23);
  for (let index = 0; index < 260; index += 1) {
    const theta = random() * Math.PI * 2;
    const y = 0.22 + random() * 0.76;
    const radius = Math.sqrt(1 - y * y);
    starPositions.push(Math.cos(theta) * radius * 220, y * 220, Math.sin(theta) * radius * 220);
  }
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      color: 0xbfe6dc,
      size: 0.65,
      transparent: true,
      opacity: 0.5,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    })
  );
  stars.renderOrder = -8;
  scene.add(stars);

  return { sunDirection, stars };
}

function createTerrain(scene) {
  const geometry = new THREE.PlaneGeometry(190, 190, 130, 130);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  const colors = [];
  const low = new THREE.Color(COLORS.groundLow);
  const high = new THREE.Color(COLORS.groundHigh);
  const dry = new THREE.Color(COLORS.groundDry);
  const scratch = new THREE.Color();

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const height = terrainHeight(x, z);
    position.setY(index, height);
    const wave = (Math.sin(x * 0.16 + z * 0.11) + 1) * 0.5;
    const lift = THREE.MathUtils.clamp((height + 0.9) / 1.9, 0, 1);
    scratch.copy(low).lerp(high, lift * 0.7 + wave * 0.3);
    const dryness = Math.max(0, Math.sin(x * 0.071 - z * 0.093) * 0.5 + 0.5) ** 2;
    scratch.lerp(dry, dryness * 0.18);
    const speck = (Math.sin(x * 2.7 + z * 3.1) * Math.cos(x * 1.9 - z * 2.4) * 0.5 + 0.5) * 0.16 + 0.86;
    scratch.multiplyScalar(speck);
    colors.push(scratch.r, scratch.g, scratch.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.98,
    metalness: 0.01
  });
  const terrain = new THREE.Mesh(geometry, material);
  terrain.receiveShadow = true;
  scene.add(terrain);

  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(4.1, 56),
    new THREE.MeshStandardMaterial({ color: 0x28362d, roughness: 1, metalness: 0.02 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(-9, 0.012, 0);
  pad.receiveShadow = true;
  scene.add(pad);

  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(5.1, 5.16, 128),
    new THREE.MeshBasicMaterial({
      color: COLORS.greenBright,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    })
  );
  scanRing.rotation.x = -Math.PI / 2;
  scanRing.position.set(-9, 0.018, 0);
  scene.add(scanRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 4.63, 128),
    new THREE.MeshBasicMaterial({
      color: 0x7ce8c4,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(-9, 0.016, 0);
  scene.add(innerRing);

  return { terrain, scanRing, innerRing, pad };
}

function createHills(scene) {
  const material = new THREE.MeshStandardMaterial({ color: 0x071b18, roughness: 1, metalness: 0, flatShading: true });
  const random = seededRandom(7);
  const hills = new THREE.Group();
  const geometry = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
  for (let index = 0; index < 13; index += 1) {
    const angle = -Math.PI * 0.95 + (index / 12) * Math.PI * 1.9 + (random() - 0.5) * 0.1;
    const distance = 72 + random() * 48;
    const radius = 22 + random() * 30;
    const height = 4 + random() * 8;
    const hill = new THREE.Mesh(geometry, material);
    hill.position.set(Math.cos(angle) * distance - 2, -1.5, Math.sin(angle) * distance);
    hill.scale.set(radius, height, radius * 0.75);
    hill.rotation.y = random() * Math.PI;
    hills.add(hill);
  }
  scene.add(hills);
  return hills;
}

function createClouds(scene) {
  const texture = radialTexture(256, [
    [0, "rgba(240,252,248,0.5)"],
    [0.35, "rgba(214,240,233,0.25)"],
    [1, "rgba(200,230,225,0)"]
  ]);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    fog: false,
    color: 0xb9d8d2
  });
  const random = seededRandom(31);
  const clouds = [];
  for (let index = 0; index < 7; index += 1) {
    const sprite = new THREE.Sprite(material.clone());
    sprite.material.opacity = 0.07 + random() * 0.06;
    sprite.position.set(-110 + random() * 220, 28 + random() * 24, -120 - random() * 50);
    const width = 70 + random() * 70;
    sprite.scale.set(width, width * 0.26, 1);
    sprite.renderOrder = -7;
    scene.add(sprite);
    clouds.push(sprite);
  }
  return clouds;
}

function createTrees(scene) {
  const trunk = new THREE.CylinderGeometry(0.035, 0.05, 0.35, 5);
  trunk.translate(0, 0.175, 0);
  const layerOne = new THREE.ConeGeometry(0.24, 0.62, 6);
  layerOne.translate(0, 0.62, 0);
  const layerTwo = new THREE.ConeGeometry(0.17, 0.52, 6);
  layerTwo.translate(0, 1.0, 0);
  const layerThree = new THREE.ConeGeometry(0.1, 0.4, 6);
  layerThree.translate(0, 1.32, 0);
  const geometry = mergeGeometries([trunk, layerOne, layerTwo, layerThree], false);
  trunk.dispose();
  layerOne.dispose();
  layerTwo.dispose();
  layerThree.dispose();

  const material = new THREE.MeshStandardMaterial({ color: 0x1b4436, roughness: 0.95, metalness: 0, flatShading: true });
  const count = 110;
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const random = seededRandom(13);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 30) {
    guard += 1;
    const angle = random() * Math.PI * 2;
    const radius = 17 + Math.pow(random(), 0.6) * 58;
    const x = -2 + Math.cos(angle) * radius;
    const z = 1 + Math.sin(angle) * radius * 0.82;
    if (x > -13 && x < 15 && z > -4 && z < 12) continue;
    if (Math.hypot(x + 9, z) < 7) continue;
    if (Math.hypot(x - 9, z - 2) < 8) continue;
    if (Math.hypot(x - 22, z + 5) < 6) continue;
    const scale = 1.6 + random() * 3.4;
    dummy.position.set(x, terrainHeight(x, z) - 0.02, z);
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.scale.set(scale * (0.8 + random() * 0.4), scale, scale * (0.8 + random() * 0.4));
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.setHSL(0.42 + random() * 0.05, 0.24 + random() * 0.14, 0.1 + random() * 0.08);
    mesh.setColorAt(placed, color);
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}

function createRocks(scene) {
  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const material = new THREE.MeshStandardMaterial({ color: 0x364a42, roughness: 0.9, flatShading: true });
  const mesh = new THREE.InstancedMesh(geometry, material, 28);
  const random = seededRandom(19);
  const dummy = new THREE.Object3D();
  let placed = 0;
  let guard = 0;
  while (placed < 28 && guard < 400) {
    guard += 1;
    const angle = random() * Math.PI * 2;
    const radius = 12 + random() * 48;
    const x = -2 + Math.cos(angle) * radius;
    const z = 1 + Math.sin(angle) * radius;
    if (x > -14 && x < 15 && z > -5 && z < 13) continue;
    const scale = 0.15 + random() * 0.5;
    dummy.position.set(x, terrainHeight(x, z) + scale * 0.25, z);
    dummy.rotation.set(random() * 3, random() * 3, random() * 3);
    dummy.scale.set(scale, scale * 0.55, scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}

function createMiniTurbine(scale = 1) {
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xc9d8cf, roughness: 0.6, metalness: 0.2 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.32 * scale, 7 * scale, 10), white);
  tower.position.y = 3.5 * scale;
  group.add(tower);
  const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.7 * scale, 0.32 * scale, 1.35 * scale), white);
  nacelle.position.set(0, 7.05 * scale, -0.15 * scale);
  group.add(nacelle);
  const rotor = new THREE.Group();
  rotor.position.set(0, 7.05 * scale, 0.72 * scale);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.19 * scale, 10, 8), white);
  rotor.add(hub);
  for (let index = 0; index < 3; index += 1) {
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * scale, 0.075 * scale, 3.2 * scale, 4), white);
    blade.position.y = 1.65 * scale;
    const mount = new THREE.Group();
    mount.rotation.z = (index * Math.PI * 2) / 3;
    mount.add(blade);
    rotor.add(mount);
  }
  group.add(rotor);
  group.userData.rotor = rotor;
  return group;
}

function createBackgroundTurbines(scene) {
  const entries = [
    { x: 0, z: -48, scale: 0.95 },
    { x: -26, z: -58, scale: 0.8 },
    { x: 19, z: -62, scale: 0.9 },
    { x: -46, z: -42, scale: 0.7 }
  ];
  const rotors = [];
  for (const entry of entries) {
    const turbine = createMiniTurbine(entry.scale);
    turbine.position.set(entry.x, terrainHeight(entry.x, entry.z) - 0.1, entry.z);
    scene.add(turbine);
    rotors.push(turbine.userData.rotor);
  }
  return rotors;
}

function createWindField(scene, detail = 1) {
  const count = Math.round(240 * detail);
  const positions = new Float32Array(count * 6);
  const seeds = [];
  const random = seededRandom(41);
  for (let index = 0; index < count; index += 1) {
    seeds.push({
      x: -32 + random() * 58,
      y: 1.4 + random() * 15,
      z: -20 + random() * 40,
      length: 0.6 + random() * 1.6,
      speed: 0.65 + random() * 0.7,
      drift: (random() - 0.5) * 0.35
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color: 0xb7f5e4,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  scene.add(lines);

  function update(dt, windSpeed, strength = 1) {
    const speed = Math.max(1.4, windSpeed) * 0.46;
    for (let index = 0; index < count; index += 1) {
      const seed = seeds[index];
      seed.z -= speed * seed.speed * dt;
      seed.x += seed.drift * dt * 0.4;
      if (seed.z < -22) {
        seed.z += 44;
        seed.x = -32 + Math.random() * 58;
        seed.y = 1.4 + Math.random() * 15;
      }
      const offset = index * 6;
      const length = seed.length * Math.min(1.5, speed * 0.34);
      positions[offset] = seed.x;
      positions[offset + 1] = seed.y;
      positions[offset + 2] = seed.z;
      positions[offset + 3] = seed.x + seed.drift * 0.35;
      positions[offset + 4] = seed.y + 0.05;
      positions[offset + 5] = seed.z - length;
    }
    geometry.attributes.position.needsUpdate = true;
    material.opacity = 0.015 + strength * 0.06;
  }

  return { lines, update, material };
}

export function createEnvironment(scene, { detail = 1 } = {}) {
  scene.background = new THREE.Color(COLORS.skyTop);
  scene.fog = new THREE.FogExp2(COLORS.fog, 0.0095);

  const { sunDirection } = createSky(scene);
  const terrain = createTerrain(scene);
  createHills(scene);
  const clouds = [];
  const trees = createTrees(scene);
  const rocks = createRocks(scene);
  const backgroundRotors = createBackgroundTurbines(scene);
  const windField = createWindField(scene, detail);

  const hemisphere = new THREE.HemisphereLight(0xa6ded1, 0x04110e, 0.9);
  scene.add(hemisphere);

  const sunLight = new THREE.DirectionalLight(0xffc68c, 1.75);
  sunLight.position.set(36, 30, -12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -38;
  sunLight.shadow.camera.right = 38;
  sunLight.shadow.camera.top = 34;
  sunLight.shadow.camera.bottom = -26;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 120;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.022;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x4bd6c4, 1.05);
  rimLight.position.set(-26, 14, -30);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0x6d9aae, 0.45);
  fillLight.position.set(12, 8, 30);
  scene.add(fillLight);

  const substationLight = new THREE.PointLight(0xffc27a, 22, 14, 2);
  substationLight.position.set(8, 4.5, 3.5);
  scene.add(substationLight);

  const nacelleLight = new THREE.PointLight(0x54e8cf, 3.4, 5.2, 2);
  nacelleLight.position.set(-9, 8.55, 0.35);
  scene.add(nacelleLight);

  function update(dt, elapsed, windSpeed, stageKey) {
    windField.update(dt, windSpeed, stageKey === "wind-capture" ? 1.25 : 0.55);
    backgroundRotors.forEach((rotor, index) => {
      rotor.rotation.z += dt * (0.12 + index * 0.012) * Math.min(1.8, Math.max(0.2, windSpeed / 10));
    });
    terrain.scanRing.rotation.z += dt * 0.014;
    terrain.scanRing.material.opacity = 0.13 + Math.sin(elapsed * 1.3) * 0.05;
    clouds.forEach((cloud, index) => {
      cloud.position.x += dt * (0.32 + index * 0.04);
      if (cloud.position.x > 130) cloud.position.x = -130;
    });
  }

  return {
    update,
    windField,
    sunDirection,
    sunLight,
    trees,
    rocks,
    clouds,
    backgroundRotors,
    terrain
  };
}
