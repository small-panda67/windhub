import * as THREE from "three";
import { COLORS, standard, metal, ghostShell, glow, lineMaterial } from "./palette.js";
import {
  createBladeGeometry,
  createBoltRing,
  createGearGeometry,
  markDetail,
  roundedBoxGeometry,
  signTexture,
  textTexture,
  tubeGeometry
} from "./geometry.js";

const X = -9;
const AXIS_Y = 8.18;
const TOWER_BASE_Y = 0.44;
const TOWER_TOP_Y = 7.62;

function makeTowerSegment(bottomY, topY, bottomRadius, topRadius, material) {
  const group = new THREE.Group();
  const height = topY - bottomY;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(topRadius, bottomRadius, height, 40, 1, false), material);
  tower.position.y = bottomY + height / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);
  return group;
}

function addFlange(group, y, radius, material) {
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.035, radius + 0.035, 0.08, 40), material);
  flange.position.y = y;
  flange.castShadow = true;
  group.add(flange);
  return flange;
}

function createBladeGroup(geometry, material, rootMaterial, index) {
  const mount = new THREE.Group();
  mount.rotation.z = (index * Math.PI * 2) / 3;

  const blade = new THREE.Group();
  const bladeMesh = new THREE.Mesh(geometry, material);
  bladeMesh.position.y = 0.46;
  bladeMesh.castShadow = true;
  bladeMesh.receiveShadow = true;
  blade.add(bladeMesh);

  const root = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.44, 20), rootMaterial);
  root.position.y = 0.68;
  root.castShadow = true;
  blade.add(root);

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.07, 24), rootMaterial);
  flange.position.y = 0.5;
  blade.add(flange);

  const tipLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xff5a4d, emissive: 0xff3a2c, emissiveIntensity: 2.2, roughness: 0.4 })
  );
  tipLight.position.set(0, 5.14, 0.02);
  blade.add(tipLight);

  mount.add(blade);
  return { mount, blade, tipLight };
}

function createHub() {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.47, 26, 20),
    standard(COLORS.blade, { roughness: 0.42, metalness: 0.24 })
  );
  shell.scale.set(1, 1, 1.12);
  shell.castShadow = true;
  group.add(shell);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.62, 26),
    standard(COLORS.blade, { roughness: 0.38, metalness: 0.3 })
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.74;
  nose.castShadow = true;
  group.add(nose);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.025, 8, 36), metal(COLORS.green, { roughness: 0.35 }));
  trim.position.z = 0.46;
  group.add(trim);

  for (let index = 0; index < 3; index += 1) {
    const angle = (index * Math.PI * 2) / 3;
    const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.18, 22), standard(COLORS.bladeRoot, { roughness: 0.55 }));
    cover.position.set(-Math.sin(angle) * 0.45, Math.cos(angle) * 0.45, 0);
    cover.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), angle);
    cover.castShadow = true;
    group.add(cover);
  }

  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), metal(COLORS.steelDark));
  hatch.rotation.x = Math.PI / 2;
  hatch.position.set(0, 0.3, 0.44);
  group.add(hatch);

  return group;
}

function createNacelle() {
  const group = new THREE.Group();
  const shellMaterial = ghostShell(0xc4d3cb, 0.24, { roughness: 0.68, metalness: 0.04, side: THREE.FrontSide });
  const decalMaterial = new THREE.MeshBasicMaterial({
    map: textTexture({
      title: "5.0 MW",
      subtitle: "ONSHORE WIND TURBINE · 源知",
      width: 1024,
      height: 256,
      color: "#f2fbf5",
      accent: "#62e0bd"
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  decalMaterial.userData.decal = true;

  const bodyGeometry = roundedBoxGeometry(1.34, 1.02, 2.95, 0.2);
  const body = new THREE.Mesh(bodyGeometry, shellMaterial);
  body.castShadow = false;
  body.receiveShadow = true;
  body.userData.shell = true;
  group.add(body);

  const liner = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.92, 2.65),
    new THREE.MeshBasicMaterial({ color: 0x040f0c, side: THREE.BackSide, toneMapped: false })
  );
  liner.position.set(0, 0, -0.06);
  liner.userData.noPick = true;
  liner.castShadow = true;
  group.add(liner);

  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(bodyGeometry, 34),
    new THREE.LineBasicMaterial({ color: 0x9ff5d8, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false })
  );
  edge.userData.noPick = true;
  group.add(edge);

  const fairing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.52, 26, 1, false), shellMaterial);
  fairing.rotation.x = Math.PI / 2;
  fairing.position.z = 1.66;
  fairing.userData.shell = true;
  group.add(fairing);

  const rearCap = new THREE.Mesh(roundedBoxGeometry(1.14, 0.84, 0.28, 0.12), shellMaterial);
  rearCap.position.z = -1.5;
  rearCap.userData.shell = true;
  group.add(rearCap);

  const hatch = new THREE.Mesh(roundedBoxGeometry(0.72, 0.14, 1.3, 0.06), shellMaterial);
  hatch.position.set(0, 0.56, -0.2);
  hatch.userData.shell = true;
  group.add(hatch);

  const cooler = new THREE.Mesh(roundedBoxGeometry(0.6, 0.2, 0.74, 0.05), standard(COLORS.steel, { roughness: 0.5, metalness: 0.4 }));
  cooler.position.set(0.05, 0.66, -0.72);
  cooler.castShadow = true;
  group.add(cooler);
  for (let index = 0; index < 5; index += 1) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.035), metal(COLORS.steelDark, { roughness: 0.6 }));
    slat.position.set(0.05, 0.68, -0.36 - index * 0.13);
    group.add(slat);
  }

  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), metal(COLORS.steelDark));
  fan.rotation.x = Math.PI / 2;
  fan.position.set(0.05, 0.7, -1.12);
  group.add(fan);

  const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.42), decalMaterial);
  decal.position.set(0.676, 0.16, -0.28);
  decal.rotation.y = Math.PI / 2;
  decal.userData.noPick = true;
  group.add(decal);

  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 1.9), metal(COLORS.green, { roughness: 0.4 }));
  sideStripe.position.set(0.66, -0.26, -0.1);
  group.add(sideStripe);

  for (let index = 0; index < 3; index += 1) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.82, 0.055),
      standard(COLORS.steelDark, { roughness: 0.55, metalness: 0.5 })
    );
    rib.position.set(0, -0.05, -1.15 + index * 1.12);
    rib.castShadow = true;
    group.add(rib);
  }

  const lights = [];
  const lightMaterial = new THREE.MeshStandardMaterial({ color: 0xff5d4f, emissive: 0xff2f22, emissiveIntensity: 2.4, roughness: 0.35 });
  for (const z of [0.95, -1.38]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), lightMaterial.clone());
    bulb.position.set(0, 0.57, z);
    group.add(bulb);
    lights.push(bulb);
  }

  return { group, edge, lights };
}

function createAnemometer() {
  const group = new THREE.Group();
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.62, 8), metal(COLORS.steelLight));
  mast.position.y = 0.31;
  group.add(mast);

  const cups = new THREE.Group();
  cups.position.y = 0.63;
  for (let index = 0; index < 3; index += 1) {
    const angle = (index * Math.PI * 2) / 3;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 5), metal(COLORS.steelLight));
    arm.position.set(Math.cos(angle) * 0.12, 0, Math.sin(angle) * 0.12);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = -angle;
    cups.add(arm);
    const cup = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      standard(0xe8f2ec, { roughness: 0.5, side: THREE.DoubleSide })
    );
    cup.position.set(Math.cos(angle) * 0.235, 0, Math.sin(angle) * 0.235);
    cup.rotation.y = -angle;
    cups.add(cup);
  }
  group.add(cups);

  const vanePivot = new THREE.Group();
  vanePivot.position.set(0, 0.58, 0);
  const vaneRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5), metal(COLORS.steelLight));
  vaneRod.rotation.z = Math.PI / 2;
  vanePivot.add(vaneRod);
  const vane = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.16), standard(0xe8f2ec));
  vane.position.x = -0.16;
  vanePivot.add(vane);
  group.add(vanePivot);

  return { group, cups };
}

function createGearbox() {
  const group = new THREE.Group();
  const housingMaterial = ghostShell(0x12352e, 0.3, { roughness: 0.85, metalness: 0.02 });
  const housing = new THREE.Mesh(roundedBoxGeometry(0.84, 0.68, 0.98, 0.08), housingMaterial);
  housing.castShadow = true;
  housing.userData.shell = true;
  group.add(housing);
  const housingEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(housing.geometry, 36),
    new THREE.LineBasicMaterial({ color: 0x9ff5d8, transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false })
  );
  housingEdges.userData.noPick = true;
  group.add(housingEdges);

  const cover = new THREE.Mesh(roundedBoxGeometry(0.5, 0.07, 0.38, 0.03), metal(COLORS.copperDark));
  cover.position.set(0, 0.37, 0.08);
  group.add(cover);
  for (let index = 0; index < 6; index += 1) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.02), metal(COLORS.steelLight, { roughness: 0.5 }));
    fin.position.set(0, 0.36, -0.28 + index * 0.12);
    group.add(fin);
  }

  const gearMaterial = metal(COLORS.copper, { roughness: 0.42, metalness: 0.6 });
  const gearMaterialLight = metal(COLORS.amber, { roughness: 0.44, metalness: 0.55 });
  const gears = [];
  const gearLarge = new THREE.Mesh(createGearGeometry(0.27, 30, 0.07, 0.06), gearMaterial);
  gearLarge.position.set(-0.02, 0.02, 0.14);
  group.add(gearLarge);
  gears.push({ mesh: gearLarge, speed: -0.55 });

  const gearMid = new THREE.Mesh(createGearGeometry(0.18, 20, 0.06, 0.045), gearMaterialLight);
  gearMid.position.set(0.17, 0.14, -0.12);
  group.add(gearMid);
  gears.push({ mesh: gearMid, speed: 0.9 });

  const gearSmall = new THREE.Mesh(createGearGeometry(0.115, 14, 0.055, 0.035), gearMaterial);
  gearSmall.position.set(0.26, 0.01, -0.28);
  group.add(gearSmall);
  gears.push({ mesh: gearSmall, speed: -1.8 });

  const highSpeedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.4, 14), metal(COLORS.steelLight));
  highSpeedShaft.rotation.x = Math.PI / 2;
  highSpeedShaft.position.set(0.26, 0.01, -0.52);
  group.add(highSpeedShaft);

  const feet = [-0.36, 0.36].map((x) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.9), metal(COLORS.steelDark));
    foot.position.set(x, -0.38, 0);
    return foot;
  });
  feet.forEach((foot) => group.add(foot));

  return { group, gears };
}

function createGenerator() {
  const group = new THREE.Group();
  const casingMaterial = ghostShell(0x143a32, 0.3, { roughness: 0.82, metalness: 0.02 });
  const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 1.0, 30, 1, false), casingMaterial);
  casing.rotation.x = Math.PI / 2;
  casing.castShadow = true;
  casing.userData.shell = true;
  group.add(casing);
  const casingEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(casing.geometry, 40),
    new THREE.LineBasicMaterial({ color: 0x9ff5d8, transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false })
  );
  casingEdges.userData.noPick = true;
  group.add(casingEdges);

  for (let index = 0; index < 8; index += 1) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.344, 0.014, 6, 30), metal(COLORS.steelLight, { roughness: 0.5 }));
    rib.position.z = -0.42 + index * 0.12;
    group.add(rib);
  }

  const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 30), standard(0x27453d, { roughness: 0.7, metalness: 0.08 }));
  endCap.rotation.x = Math.PI / 2;
  endCap.position.z = -0.54;
  endCap.castShadow = true;
  group.add(endCap);

  const fanHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 24), metal(COLORS.steel));
  fanHousing.rotation.x = Math.PI / 2;
  fanHousing.position.z = -0.66;
  group.add(fanHousing);

  const terminal = new THREE.Mesh(roundedBoxGeometry(0.36, 0.24, 0.3, 0.04), metal(COLORS.steelDark));
  terminal.position.set(0, 0.4, -0.12);
  terminal.castShadow = true;
  group.add(terminal);

  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.84, 22), metal(COLORS.copperDark, { roughness: 0.4, metalness: 0.5 }));
  rotor.rotation.x = Math.PI / 2;
  group.add(rotor);

  for (let index = 0; index < 5; index += 1) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.026, 8, 30), metal(COLORS.copper, { roughness: 0.38, metalness: 0.55 }));
    coil.position.z = -0.32 + index * 0.16;
    group.add(coil);
  }

  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 22), metal(COLORS.steelLight));
  fan.rotation.x = Math.PI / 2;
  fan.position.z = -0.76;
  group.add(fan);

  return group;
}

function createConverter() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 1.36), standard(COLORS.concrete, { roughness: 0.9 }));
  base.position.y = 0.06;
  base.receiveShadow = true;
  group.add(base);

  const cabinetMaterial = standard(0x96a89d, { roughness: 0.5, metalness: 0.35 });
  const cabinet = new THREE.Mesh(roundedBoxGeometry(1.38, 1.46, 1.04, 0.05), cabinetMaterial);
  cabinet.position.y = 0.84;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);
  markDetail(cabinet, "converter", { shell: true, start: 0, end: 0.42 });

  const top = new THREE.Mesh(roundedBoxGeometry(1.48, 0.1, 1.14, 0.03), metal(COLORS.steelDark));
  top.position.y = 1.6;
  top.castShadow = true;
  group.add(top);
  markDetail(top, "converter", { offset: [0, 0.42, 0], shell: true, start: 0.02, end: 0.42 });

  // 正面柜门：整扇门绕左侧铰链打开，门上的标牌和散热栅一起转动。
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.64, 0.82, 0.55);
  group.add(doorPivot);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.12, 0.03), standard(0x7f9488, { roughness: 0.55 }));
  door.position.set(0.64, 0, 0);
  door.castShadow = true;
  doorPivot.add(door);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.03), metal(COLORS.steelLight));
  handle.position.set(1.22, 0, 0.025);
  doorPivot.add(handle);
  for (let index = 0; index < 7; index += 1) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.018, 0.02), metal(COLORS.steelDark));
    vent.position.set(0.64, 0.38 - index * 0.085, 0.02);
    doorPivot.add(vent);
  }
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.28),
    new THREE.MeshBasicMaterial({ map: signTexture("变流器", "CONVERTER", "#62e0bd"), transparent: true, toneMapped: false })
  );
  sign.position.set(0.64, 0.31, 0.022);
  doorPivot.add(sign);
  markDetail(doorPivot, "converter", { rotate: [0, -1.85, 0], start: 0, end: 0.3 });

  // 柜体正面的散热风机。
  const fanGroup = new THREE.Group();
  fanGroup.position.set(-0.38, 0.55, 0.53);
  group.add(fanGroup);
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 6, 24), metal(COLORS.steelDark));
  fanGroup.add(fanRing);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12), metal(COLORS.steelLight));
  fanHub.rotation.x = Math.PI / 2;
  fanHub.position.z = 0.025;
  fanGroup.add(fanHub);
  const fanRotor = new THREE.Group();
  fanRotor.position.z = 0.03;
  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 0.016), metal(COLORS.steelLight));
    blade.position.set(Math.cos(angle) * 0.1, Math.sin(angle) * 0.1, 0);
    blade.rotation.z = angle;
    fanRotor.add(blade);
  }
  fanGroup.add(fanRotor);
  fanRotor.userData.detailSpin = { key: "converter", axis: "z", speed: 8 };

  const moduleMaterial = standard(0x344b40, { roughness: 0.58, metalness: 0.4 });
  const copper = metal(COLORS.copperDark, { roughness: 0.42 });
  const ledMaterial = new THREE.MeshBasicMaterial({ color: 0x62e0bd, toneMapped: false });

  for (let index = 0; index < 3; index += 1) {
    const module = new THREE.Group();
    module.position.set(-0.16, 0.55 + index * 0.33, 0.02);
    const body = new THREE.Mesh(roundedBoxGeometry(0.78, 0.24, 0.38, 0.018), moduleMaterial);
    body.castShadow = true;
    module.add(body);
    const busbar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.028, 0.028), copper);
    busbar.position.set(0, 0.02, 0.2);
    module.add(busbar);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.014), ledMaterial);
    led.position.set(-0.1, 0.11, 0.195);
    module.add(led);
    group.add(module);
    markDetail(module, "converter", { offset: [0.08 - index * 0.08, 0.14, 0.66 + index * 0.12], start: 0.22 + index * 0.06, end: 0.68 + index * 0.06 });
  }

  const busbarGroup = new THREE.Group();
  for (const x of [-0.4, 0, 0.4]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.0, 0.035), copper);
    bar.position.set(x, 0.85, -0.34);
    busbarGroup.add(bar);
  }
  group.add(busbarGroup);
  markDetail(busbarGroup, "converter", { offset: [0, 0.36, 0.14], start: 0.3, end: 0.72 });

  const control = new THREE.Group();
  control.position.set(0.4, 1.1, -0.1);
  const controlBody = new THREE.Mesh(roundedBoxGeometry(0.34, 0.3, 0.2, 0.015), moduleMaterial);
  control.add(controlBody);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.12),
    new THREE.MeshBasicMaterial({ map: textTexture({ title: "PWM", subtitle: "CONTROL", width: 256, height: 160, color: "#d9fff2", accent: "#62e0bd" }), transparent: true, toneMapped: false })
  );
  screen.position.z = 0.105;
  control.add(screen);
  group.add(control);
  markDetail(control, "converter", { offset: [0.28, 0.2, 0.18], start: 0.3, end: 0.74 });

  const reactor = new THREE.Group();
  reactor.position.set(-0.42, 0.86, -0.26);
  const reactorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.44, 14), moduleMaterial);
  reactor.add(reactorCore);
  for (const y of [-0.16, -0.05, 0.06, 0.17]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.025, 14), copper);
    ring.position.y = y;
    reactor.add(ring);
  }
  group.add(reactor);
  markDetail(reactor, "converter", { offset: [-0.24, 0.3, 0.34], start: 0.36, end: 0.78 });

  return group;
}

function createTowerCable() {
  const group = new THREE.Group();
  const trayMaterial = metal(COLORS.steelDark, { roughness: 0.56 });
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.09, 7.1, 0.22), trayMaterial);
  tray.position.set(0.52, 4.0, 0.04);
  tray.castShadow = true;
  group.add(tray);

  for (let index = 0; index < 6; index += 1) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.3), trayMaterial);
    bracket.position.set(0.48, 0.8 + index * 1.2, 0.04);
    group.add(bracket);
  }

  const path = [
    [0.47, 7.55, 0.06],
    [0.47, 6.1, 0.06],
    [0.47, 4.0, 0.06],
    [0.47, 1.2, 0.06],
    [0.42, 0.32, 0.08],
    [-0.25, 0.2, 0.6],
    [-1.2, 0.18, 1.7],
    [-2.2, 0.28, 2.7],
    [-2.7, 0.42, 3.16]
  ].map(([x, y, z]) => new THREE.Vector3(X + x, y, z));
  const cable = new THREE.Mesh(
    tubeGeometry(path, 0.048, 100, 6),
    glow(COLORS.amber, 1.1, { roughness: 0.4, metalness: 0.2 })
  );
  cable.castShadow = true;
  group.add(cable);

  const junction = new THREE.Mesh(roundedBoxGeometry(0.34, 0.34, 0.22, 0.03), metal(COLORS.steel));
  junction.position.set(X + 0.18, 0.34, 0.6);
  group.add(junction);

  return group;
}

function createYawSystem() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.14, 32), metal(COLORS.steelDark));
  base.position.y = 7.62;
  base.castShadow = true;
  group.add(base);

  const ring = new THREE.Mesh(createGearGeometry(0.5, 44, 0.1, 0.29), metal(COLORS.copperDark, { roughness: 0.4 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 7.73;
  ring.castShadow = true;
  group.add(ring);

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.05, 32), metal(COLORS.steel));
  platform.position.y = 7.69;
  group.add(platform);

  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2 + Math.PI / 4;
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.3, 12), metal(COLORS.steelLight));
    motor.position.set(Math.cos(angle) * 0.36, 7.86, Math.sin(angle) * 0.36);
    motor.castShadow = true;
    group.add(motor);
    const pinion = new THREE.Mesh(createGearGeometry(0.085, 12, 0.06, 0.02), metal(COLORS.copper));
    pinion.rotation.x = -Math.PI / 2;
    pinion.position.set(Math.cos(angle) * 0.36, 7.75, Math.sin(angle) * 0.36);
    group.add(pinion);
  }

  return group;
}

export function createTurbine(scene, registry) {
  const animated = { gears: [], blinkers: [], rotorPivot: null, anemometerCups: null };
  const frameExplode = [];

  // ---- 基础 ----
  const foundation = new THREE.Group();
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.3, 0.1, 40), standard(COLORS.concreteDark, { roughness: 0.95 }));
  skirt.position.y = 0.05;
  skirt.receiveShadow = true;
  foundation.add(skirt);
  const octagon = new THREE.Mesh(
    new THREE.CylinderGeometry(1.78, 1.98, 0.4, 8),
    standard(COLORS.concrete, { roughness: 0.9, flatShading: true })
  );
  octagon.position.y = 0.22;
  octagon.castShadow = true;
  octagon.receiveShadow = true;
  foundation.add(octagon);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.14, 0.12, 40), standard(COLORS.concreteDark, { roughness: 0.92 }));
  plinth.position.y = 0.38;
  plinth.castShadow = true;
  foundation.add(plinth);
  foundation.add(
    createBoltRing(0.73, 18, 0.036, 0.24, metal(COLORS.steelLight, { roughness: 0.45 }), 0.48)
  );
  const trench = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 1.4), standard(COLORS.concreteDark, { roughness: 0.95 }));
  trench.position.set(0.2, 0.05, 2.0);
  foundation.add(trench);
  foundation.position.x = X;
  scene.add(foundation);
  registry.add("foundation", { object: foundation }, { label: [X - 0.85, 0.62, 1.9] });

  // ---- 塔筒 ----
  const towerMaterial = standard(COLORS.tower, { roughness: 0.46, metalness: 0.28 });
  const towerEdgeMaterial = metal(COLORS.towerShade, { roughness: 0.5 });
  const seg1 = makeTowerSegment(TOWER_BASE_Y, 2.74, 0.62, 0.53, towerMaterial);
  addFlange(seg1, 2.74, 0.53, towerEdgeMaterial);
  const seg2 = makeTowerSegment(2.74, 5.16, 0.53, 0.425, towerMaterial);
  addFlange(seg2, 5.16, 0.425, towerEdgeMaterial);
  const seg3 = makeTowerSegment(5.16, TOWER_TOP_Y, 0.425, 0.33, towerMaterial);
  addFlange(seg3, TOWER_TOP_Y, 0.33, towerEdgeMaterial);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.98, 0.06), metal(COLORS.steelDark));
  doorFrame.position.set(0, 1.24, 0.56);
  seg1.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.86, 0.03), standard(0xb7c8bd, { roughness: 0.55 }));
  door.position.set(0, 1.24, 0.595);
  seg1.add(door);
  const towerSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.24),
    new THREE.MeshBasicMaterial({ map: signTexture("禁止入内", "AUTHORIZED ONLY", "#f0b94f"), transparent: true, toneMapped: false })
  );
  towerSign.position.set(0, 0.72, 0.598);
  seg1.add(towerSign);
  for (const segment of [seg1, seg2, seg3]) segment.position.x = X;
  scene.add(seg1, seg2, seg3);
  registry.add(
    "tower",
    [
      { object: seg1, explode: [0, 0.15, 0] },
      { object: seg2, explode: [0, 1.1, 0] },
      { object: seg3, explode: [0, 2.05, 0] }
    ],
    { label: [X, 4.35, 0.7], focus: [X, 3.8, 0], focusRadius: 3.9 }
  );

  // ---- 偏航 ----
  const yaw = createYawSystem();
  yaw.position.x = X;
  scene.add(yaw);
  registry.add("yaw-system", { object: yaw, explode: [0, 2.6, 0] }, { label: [X + 0.7, 7.5, 0.4] });

  // ---- 机舱罩 ----
  const nacelle = createNacelle();
  nacelle.group.position.set(X, AXIS_Y - 0.02, 0.05);
  scene.add(nacelle.group);
  nacelle.lights.forEach((light, index) => animated.blinkers.push({ mesh: light, phase: index * 0.8 }));
  registry.add("nacelle", { object: nacelle.group, explode: [0, 3.4, -0.4] }, {
    label: [X + 0.5, AXIS_Y + 0.56, -1.05],
    focus: [X, AXIS_Y, 0],
    focusRadius: 1.9,
    ghost: { min: 0.035, max: 0.94 }
  });

  // ---- 主机架 ----
  const bedplate = new THREE.Group();
  const frameMaterial = standard(COLORS.steelDark, { roughness: 0.62, metalness: 0.28 });
  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 2.3), frameMaterial);
  mainBeam.position.set(X, 7.86, -0.12);
  mainBeam.castShadow = true;
  bedplate.add(mainBeam);
  for (const z of [-1.1, -0.35, 0.42, 1.15]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.1), frameMaterial);
    rib.position.set(X, 7.9, z);
    bedplate.add(rib);
  }
  for (const [x, z, w] of [[X - 0.32, 0.3, 0.16], [X + 0.32, 0.3, 0.16], [X - 0.3, -1.05, 0.16], [X + 0.3, -1.05, 0.16]]) {
    const mount = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, 0.5), frameMaterial);
    mount.position.set(x, 7.96, z);
    bedplate.add(mount);
  }
  scene.add(bedplate);
  registry.add("bedplate", { object: bedplate, explode: [0, 3.8, -0.2] }, { label: [X - 0.5, 7.52, -0.8] });

  // ---- 主轴 ----
  const shaft = new THREE.Group();
  const shaftBody = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.9, 22), metal(0x8dafa4, { roughness: 0.38 }));
  shaftBody.rotation.x = Math.PI / 2;
  shaftBody.position.set(X, AXIS_Y, 1.16);
  shaftBody.castShadow = true;
  shaft.add(shaftBody);
  const shaftFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 28), metal(COLORS.steelDark));
  shaftFlange.rotation.x = Math.PI / 2;
  shaftFlange.position.set(X, AXIS_Y, 1.58);
  shaft.add(shaftFlange);
  scene.add(shaft);
  registry.add("main-shaft", { object: shaft, explode: [0, 4.2, 0.8] }, { label: [X + 0.16, AXIS_Y + 0.36, 1.1] });

  // ---- 主轴承 ----
  const bearing = new THREE.Group();
  const bearingRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 10, 30), metal(COLORS.copper, { roughness: 0.4 }));
  bearingRing.position.set(X, AXIS_Y, 1.36);
  bearing.add(bearingRing);
  const bearingHousing = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.26), metal(COLORS.steelDark));
  bearingHousing.position.set(X, AXIS_Y - 0.38, 1.36);
  bearing.add(bearingHousing);
  for (const offset of [-0.2, 0.2]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), metal(COLORS.steelLight));
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(X + offset, AXIS_Y + 0.25, 1.33);
    bearing.add(bolt);
  }
  scene.add(bearing);
  registry.add("main-bearing", { object: bearing, explode: [0, 4.5, 1.25] }, { label: [X - 0.35, AXIS_Y + 0.3, 1.42] });

  // ---- 齿轮箱 ----
  const gearbox = createGearbox();
  gearbox.group.position.set(X, AXIS_Y, 0.3);
  scene.add(gearbox.group);
  animated.gears.push(...gearbox.gears);
  registry.add("gearbox", { object: gearbox.group, explode: [0, 4.6, -0.1] }, {
    label: [X + 0.58, AXIS_Y + 0.38, 0.42],
    focus: [X, AXIS_Y, 0.3],
    focusRadius: 0.9,
    ghost: { min: 0.36, max: 0.86 }
  });

  // ---- 制动器 ----
  const brake = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.045, 28), metal(COLORS.steelLight, { roughness: 0.4 }));
  disc.rotation.x = Math.PI / 2;
  disc.position.set(X, AXIS_Y, -0.5);
  brake.add(disc);
  const caliper = new THREE.Mesh(roundedBoxGeometry(0.13, 0.22, 0.18, 0.03), metal(COLORS.copperDark));
  caliper.position.set(X, AXIS_Y + 0.18, -0.5);
  brake.add(caliper);
  const actuator = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), metal(COLORS.steelLight));
  actuator.position.set(X, AXIS_Y + 0.32, -0.5);
  brake.add(actuator);
  scene.add(brake);
  registry.add("brake", { object: brake, explode: [0, 4.95, -0.6] }, { label: [X + 0.15, AXIS_Y + 0.55, -0.5] });

  // ---- 发电机 ----
  const generator = createGenerator();
  generator.position.set(X, AXIS_Y, -1.05);
  scene.add(generator);
  registry.add("generator", { object: generator, explode: [0, 4.75, -1.2] }, {
    label: [X - 0.1, AXIS_Y + 0.5, -1.1],
    focus: [X, AXIS_Y, -1.05],
    focusRadius: 0.95,
    ghost: { min: 0.34, max: 0.92 }
  });

  // ---- 风速风向仪 ----
  const anemometer = createAnemometer();
  anemometer.group.position.set(X, 8.7, -1.14);
  scene.add(anemometer.group);
  animated.anemometerCups = anemometer.cups;
  registry.add("anemometer", { object: anemometer.group, explode: [0, 3.9, -1.0] }, { label: [X, 9.5, -1.14] });

  // ---- 塔内电缆 ----
  const towerCable = createTowerCable();
  scene.add(towerCable);
  registry.add("tower-cable", { object: towerCable }, { label: [X + 0.55, 3.7, 0.45] });

  // ---- 变流器 ----
  const converter = createConverter();
  converter.position.set(X - 2.75, 0, 3.15);
  scene.add(converter);
  registry.add("converter", { object: converter, explode: [0, 1.0, 0.5] }, { label: [X - 2.75, 2.05, 3.15] });

  // ---- 叶轮 ----
  const rotorPivot = new THREE.Group();
  rotorPivot.position.set(X, AXIS_Y, 2.05);
  scene.add(rotorPivot);
  animated.rotorPivot = rotorPivot;
  frameExplode.push({ object: rotorPivot, base: rotorPivot.position.clone(), offset: new THREE.Vector3(0, 3.1, 1.35) });

  const hub = createHub();
  rotorPivot.add(hub);
  registry.add("hub", { object: hub, explode: [0, 0.4, 0.3] }, { label: [X, AXIS_Y + 0.72, 2.52] });

  const bladeGeometry = createBladeGeometry(4.7, { sections: 26, airfoilPoints: 20 });
  const bladeMaterial = standard(COLORS.blade, { roughness: 0.42, metalness: 0.16, side: THREE.DoubleSide });
  const bladeRootMaterial = standard(COLORS.bladeRoot, { roughness: 0.56, metalness: 0.12 });
  const bladeEntries = [];
  const bladeGroups = [];
  for (let index = 0; index < 3; index += 1) {
    const { mount, blade, tipLight } = createBladeGroup(bladeGeometry, bladeMaterial, bladeRootMaterial, index);
    rotorPivot.add(mount);
    bladeGroups.push({ mount, blade });
    animated.blinkers.push({ mesh: tipLight, phase: index * 2.1 });
    bladeEntries.push({ object: blade, explode: [0, 0.58, 0] });
  }
  registry.add("blades", bladeEntries, {
    label: [X, 13.15, 2.05],
    focus: [X, AXIS_Y, 2.05],
    focusRadius: 5.4
  });

  const pitchObjects = [];
  const pitchMaterial = metal(COLORS.copper, { roughness: 0.42 });
  for (let index = 0; index < 3; index += 1) {
    const { mount } = bladeGroups[index];
    const pitchBearing = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.045, 8, 26), pitchMaterial);
    pitchBearing.rotation.x = Math.PI / 2;
    pitchBearing.position.y = 0.48;
    mount.add(pitchBearing);
    pitchObjects.push(pitchBearing);
    const drive = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.2, 10), metal(COLORS.steelLight));
    drive.position.set(0.27, 0.36, 0.2);
    mount.add(drive);
    pitchObjects.push(drive);
  }
  registry.add("pitch-system", pitchObjects.map((object) => ({ object })), { label: [X - 0.55, AXIS_Y - 0.55, 2.4] });

  // ---- 偏航回转组 ----
  // 把机舱、传动链、发电机和叶轮统一挂到塔筒轴线的回转组，
  // 运行时可通过 viewer.setYaw() 让整机对风；attach 会保留世界变换。
  const yawPivot = new THREE.Group();
  yawPivot.position.set(X, 0, 0);
  scene.add(yawPivot);
  for (const object of [nacelle.group, bedplate, shaft, bearing, gearbox.group, brake, generator, anemometer.group, rotorPivot]) {
    yawPivot.attach(object);
  }
  for (const part of registry.parts.values()) {
    for (const entry of part.objects) {
      entry.base.copy(entry.object.position);
      if (entry.object.userData.basePosition) entry.object.userData.basePosition.copy(entry.object.position);
    }
  }
  const rotorEntry = frameExplode.find((entry) => entry.object === rotorPivot);
  if (rotorEntry) rotorEntry.base.copy(rotorPivot.position);

  return {
    rotorPivot,
    yawPivot,
    rotorBase: rotorPivot.position.clone(),
    frameExplode,
    animated,
    bladeGeometry,
    bladeGroups,
    materials: {
      tower: towerMaterial,
      blade: bladeMaterial
    },
    objects: { nacelle, gearbox, generator, bearing, shaft, brake, yaw, converter, towerCable, anemometer }
  };
}
