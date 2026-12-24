import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COLORS, standard, metal, glow, lineMaterial } from "./palette.js";
import {
  beamGeometry,
  createBoltRing,
  mergeBeams,
  mergeMeshGeometries,
  markDetail,
  roundedBoxGeometry,
  saggingPoints,
  signTexture,
  textTexture,
  tubeGeometry
} from "./geometry.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const PLANT_LAYOUT = {
  turbine: V(-9, 0, 0),
  metMast: V(-17.2, 0, 8.2),
  converter: V(-11.75, 0, 3.15),
  boxTransformer: V(-6.2, 0, 4.7),
  collector: [V(-5.6, 0.1, 4.5), V(0.4, 0.1, 5.55), V(5.2, 0.1, 4.95), V(6.9, 0.1, 3.95)],
  substation: V(7.4, 0, 2.5),
  gantry: V(12.0, 0, 1.5),
  pylon: V(22, 0, -5),
  pylon2: V(34, 0, -16),
  grid: V(39, 7.8, -21)
};

function createMetMast() {
  const group = new THREE.Group();
  const whiteMaterial = standard(0xdbe7de, { roughness: 0.5, metalness: 0.3 });
  const redMaterial = standard(0xc95b4e, { roughness: 0.55, metalness: 0.2 });
  const steel = metal(COLORS.steelLight, { roughness: 0.45 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 5.2, 10), whiteMaterial);
  pole.position.y = 2.6;
  pole.castShadow = true;
  group.add(pole);
  for (const y of [1.1, 2.6, 4.1]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.18, 10), redMaterial);
    band.position.y = y;
    group.add(band);
  }

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.45), standard(COLORS.steelDark, { roughness: 0.6 }));
  base.position.set(0.2, 0.14, 0.12);
  base.castShadow = true;
  group.add(base);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.44), metal(0x314b58, { roughness: 0.4 }));
  panel.position.set(-0.42, 0.6, 0.1);
  panel.rotation.z = -0.36;
  group.add(panel);
  const panelPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), steel);
  panelPost.position.set(-0.42, 0.32, 0.1);
  group.add(panelPost);

  const instrument = new THREE.Mesh(roundedBoxGeometry(0.3, 0.26, 0.18, 0.02), standard(0xc7d6cc));
  instrument.position.set(0.3, 0.44, 0.05);
  group.add(instrument);

  const cupMaterial = standard(0xe8f2ec, { roughness: 0.5, side: THREE.DoubleSide });
  const anemometers = [];
  for (const [height, scale] of [[4.1, 0.9], [5.15, 1]]) {
    const cups = new THREE.Group();
    cups.position.y = height;
    for (let index = 0; index < 3; index += 1) {
      const angle = (index * Math.PI * 2) / 3;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3 * scale, 5), steel);
      arm.position.set(Math.cos(angle) * 0.15 * scale, 0, Math.sin(angle) * 0.15 * scale);
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = -angle;
      cups.add(arm);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.045 * scale, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), cupMaterial);
      cup.position.set(Math.cos(angle) * 0.3 * scale, 0, Math.sin(angle) * 0.3 * scale);
      cup.rotation.y = -angle;
      cups.add(cup);
    }
    group.add(cups);
    anemometers.push(cups);
  }

  const vane = new THREE.Group();
  vane.position.set(0, 4.85, 0);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.36, 5), steel);
  rod.rotation.z = Math.PI / 2;
  vane.add(rod);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.2), standard(0xe8f2ec));
  fin.position.x = -0.2;
  vane.add(fin);
  group.add(vane);

  const guyMaterial = new THREE.LineBasicMaterial({ color: 0x5b756a, transparent: true, opacity: 0.5 });
  for (let index = 0; index < 3; index += 1) {
    const angle = (index * Math.PI * 2) / 3;
    const points = [V(0, 4.9, 0), V(Math.cos(angle) * 2.3, 0.04, Math.sin(angle) * 2.3)];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), guyMaterial);
    group.add(line);
  }

  return { group, anemometers };
}

function createCoreAssembly({ width = 0.8, height = 0.62, depth = 0.32, material, accent }) {
  const group = new THREE.Group();
  const limbWidth = width * 0.16;
  const limbXs = [-width * 0.32, 0, width * 0.32];
  for (const x of limbXs) {
    const limb = new THREE.Mesh(new THREE.BoxGeometry(limbWidth, height, depth), material);
    limb.position.set(x, 0, 0);
    limb.castShadow = true;
    group.add(limb);
    for (let index = 0; index < 4; index += 1) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(limbWidth * 1.04, 0.006, 0.008), accent);
      line.position.set(x, -height * 0.34 + index * (height * 0.22), depth * 0.5 + 0.006);
      group.add(line);
    }
  }
  for (const y of [-height * 0.5, height * 0.5]) {
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(width + limbWidth, limbWidth, depth), material);
    yoke.position.set(0, y, 0);
    yoke.castShadow = true;
    group.add(yoke);
  }
  return group;
}

function createCoilAssembly({ radius = 0.17, height = 0.46, material, insulation }) {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 20, 1, true), material);
  outer.castShadow = true;
  group.add(outer);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, height * 0.92, 18, 1, true), insulation);
  group.add(inner);
  for (const y of [-height * 0.5, height * 0.5]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.028, 20), insulation);
    collar.position.y = y;
    group.add(collar);
  }
  for (let index = 0; index < 4; index += 1) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.01, radius * 1.01, 0.018, 20), insulation);
    disc.position.y = -height * 0.3 + index * (height * 0.2);
    group.add(disc);
  }
  return group;
}

function createDetailFan({ radius = 0.17, material, hubMaterial }) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.014, 6, 24), material);
  group.add(ring);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), hubMaterial);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.024;
  group.add(hub);
  const rotor = new THREE.Group();
  rotor.position.z = 0.036;
  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.78, 0.052, 0.014), material);
    blade.position.set(Math.cos(angle) * radius * 0.48, Math.sin(angle) * radius * 0.48, 0);
    blade.rotation.z = angle;
    rotor.add(blade);
  }
  group.add(rotor);
  group.userData.rotor = rotor;
  return group;
}

function createBoxTransformer() {
  const group = new THREE.Group();
  const cabinet = metal(0x6b7f74, { roughness: 0.5, metalness: 0.4 });
  const dark = metal(COLORS.steelDark, { roughness: 0.6 });
  const copper = metal(COLORS.copperDark, { roughness: 0.42 });
  const porcelain = standard(COLORS.porcelain, { roughness: 0.35 });
  const coreMaterial = standard(0x3d4b43, { roughness: 0.58, metalness: 0.5 });
  const coreAccent = metal(0x87938a, { roughness: 0.5 });
  const insulation = standard(0xb9a887, { roughness: 0.72 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.5), standard(COLORS.concrete, { roughness: 0.92 }));
  pad.position.y = 0.06;
  pad.receiveShadow = true;
  group.add(pad);

  const body = new THREE.Mesh(roundedBoxGeometry(1.35, 1.28, 1.05, 0.05), cabinet);
  body.position.y = 0.76;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  markDetail(body, "box-transformer", { shell: true, start: 0, end: 0.42 });

  const roof = new THREE.Mesh(roundedBoxGeometry(1.47, 0.1, 1.15, 0.03), dark);
  roof.position.y = 1.45;
  roof.castShadow = true;
  group.add(roof);
  markDetail(roof, "box-transformer", { offset: [0, 0.38, 0], shell: true, start: 0.02, end: 0.42 });

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.46, 0.76, 0.55);
  group.add(doorPivot);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.98, 0.025), standard(0x82968a));
  door.position.set(0.31, 0, 0);
  doorPivot.add(door);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.03), metal(COLORS.steelLight));
  handle.position.set(0.58, 0, 0.022);
  doorPivot.add(handle);
  markDetail(doorPivot, "box-transformer", { rotate: [0, -1.7, 0], start: 0, end: 0.3 });

  for (let index = 0; index < 6; index += 1) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.02), dark);
    vent.position.set(0.35, 1.2 - index * 0.08, 0.532);
    group.add(vent);
    markDetail(vent, "box-transformer", { shell: true, start: 0.06, end: 0.4 });
  }

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.32),
    new THREE.MeshBasicMaterial({ map: signTexture("35 kV 箱变", "BOX TRANSFORMER", "#62e0bd"), transparent: true, toneMapped: false })
  );
  sign.position.set(0.45, 0.95, 0.54);
  group.add(sign);
  markDetail(sign, "box-transformer", { shell: true, start: 0.06, end: 0.4 });

  const core = createCoreAssembly({ width: 0.82, height: 0.62, depth: 0.32, material: coreMaterial, accent: coreAccent });
  core.position.set(0, 0.82, -0.02);
  group.add(core);
  markDetail(core, "box-transformer", { offset: [0, 0.42, 0.12], start: 0.16, end: 0.64 });

  for (const [index, x] of [-0.3, 0, 0.3].entries()) {
    const coil = createCoilAssembly({ radius: 0.17, height: 0.48, material: copper, insulation });
    coil.position.set(x, 0.82, 0.02);
    group.add(coil);
    markDetail(coil, "box-transformer", { offset: [x * 1.6, 0.16, 0.34], start: 0.3 + index * 0.04, end: 0.78 });
  }

  const tap = new THREE.Group();
  tap.position.set(0.45, 0.78, 0.34);
  const tapBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 12), dark);
  tap.add(tapBody);
  for (let index = 0; index < 5; index += 1) {
    const contact = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 12), copper);
    contact.position.y = -0.1 + index * 0.05;
    tap.add(contact);
  }
  group.add(tap);
  markDetail(tap, "box-transformer", { offset: [0.36, 0.2, 0.24], start: 0.34, end: 0.76 });

  const fan = createDetailFan({ radius: 0.17, material: metal(COLORS.steelDark), hubMaterial: metal(COLORS.steelLight) });
  fan.position.set(-0.42, 0.32, 0.47);
  group.add(fan);
  fan.userData.rotor.userData.detailSpin = { key: "box-transformer", axis: "z", speed: 5 };
  markDetail(fan, "box-transformer", { offset: [-0.18, 0.1, 0.2], start: 0.36, end: 0.78 });

  for (const [side, x] of [[-1, -0.7], [1, 0.7]]) {
    const radiator = new THREE.Group();
    radiator.position.set(x, 0, 0);
    group.add(radiator);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.82), metal(COLORS.copperDark, { roughness: 0.5 }));
    panel.position.set(0, 0.72, 0);
    radiator.add(panel);
    for (let index = 0; index < 4; index += 1) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.68, 0.03), metal(COLORS.copper, { roughness: 0.45 }));
      fin.position.set(side * 0.035, 0.72, -0.3 + index * 0.2);
      radiator.add(fin);
    }
    markDetail(radiator, "box-transformer", { offset: [side * 0.42, 0, 0.06], start: 0.34, end: 0.8 });
  }

  for (let index = 0; index < 3; index += 1) {
    const bushingGroup = new THREE.Group();
    bushingGroup.position.set(-0.36 + index * 0.36, 1.72, -0.05);
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.48, 10), porcelain);
    bushingGroup.add(bushing);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), metal(COLORS.copper));
    cap.position.y = 0.25;
    bushingGroup.add(cap);
    group.add(bushingGroup);
    markDetail(bushingGroup, "box-transformer", { offset: [0, 0.58, 0], start: 0.28 + index * 0.03, end: 0.74 });
  }

  const inputCable = new THREE.Mesh(
    tubeGeometry(
      [
        V(-4.2, 0.2, -0.9),
        V(-3.2, 0.16, -0.6),
        V(-2.2, 0.14, 0.2),
        V(-1.5, 0.14, 0.6),
        V(-0.6, 0.2, 0.6)
      ],
      0.05,
      40,
      6
    ),
    standard(0x2b3a33, { roughness: 0.7 })
  );
  group.add(inputCable);
  inputCable.userData.noPick = true;

  return group;
}

function createCollector(registry) {
  const group = new THREE.Group();
  const points = PLANT_LAYOUT.collector.map((point) => point.clone());
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.35);
  const samples = curve.getSpacedPoints(40);

  const trench = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 80, 0.16, 8, false),
    standard(0x253b33, { roughness: 0.92 })
  );
  trench.scale.y = 0.34;
  trench.position.y = 0.04;
  trench.receiveShadow = true;
  group.add(trench);

  const cableMaterials = [COLORS.amber, COLORS.cyan, COLORS.greenBright].map((color) =>
    glow(color, 0.85, { roughness: 0.45, metalness: 0.15 })
  );
  const offsets = [-0.09, 0, 0.09];
  offsets.forEach((offset, index) => {
    const shifted = points.map((point) => point.clone().add(V(0, 0, offset)));
    const cable = new THREE.Mesh(tubeGeometry(shifted, 0.032, 90, 6), cableMaterials[index]);
    group.add(cable);
  });

  const markerMaterial = standard(0x7f9287, { roughness: 0.85 });
  const capMaterial = standard(0xd18a43, { roughness: 0.7 });
  for (let index = 0; index < 7; index += 1) {
    const t = 0.04 + index * 0.145;
    const point = curve.getPointAt(t);
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), markerMaterial);
    marker.position.set(point.x, 0.21, point.z);
    marker.castShadow = true;
    group.add(marker);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.14), capMaterial);
    cap.position.set(point.x, 0.44, point.z);
    group.add(cap);
  }

  const endBox = new THREE.Mesh(roundedBoxGeometry(0.5, 0.42, 0.6, 0.03), metal(COLORS.steel));
  endBox.position.set(7.0, 0.21, 3.9);
  endBox.castShadow = true;
  group.add(endBox);

  registry.add("collector", { object: group }, { label: [0.8, 0.8, 5.4] });
  return { group, curve, samples };
}

function createBushing(height, radius, bodyMaterial, discMaterial, discs = 5) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.4, radius * 0.5, height, 10), bodyMaterial);
  core.position.y = height / 2;
  group.add(core);
  for (let index = 0; index < discs; index += 1) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.9, 0.035, 14), discMaterial);
    disc.position.y = height * 0.18 + index * (height * 0.14);
    group.add(disc);
  }
  const terminal = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.42, 10, 8), metal(COLORS.copper));
  terminal.position.y = height + radius * 0.3;
  group.add(terminal);
  return group;
}

function createMainTransformer() {
  const group = new THREE.Group();
  const tankMaterial = metal(0x5b6f65, { roughness: 0.5, metalness: 0.4 });
  const dark = metal(COLORS.steelDark, { roughness: 0.55 });
  const copper = metal(COLORS.copperDark, { roughness: 0.45 });
  const porcelain = standard(COLORS.porcelain, { roughness: 0.3, metalness: 0.05 });
  const coreMaterial = standard(0x3d4b43, { roughness: 0.58, metalness: 0.5 });
  const coreAccent = metal(0x87938a, { roughness: 0.5 });
  const insulation = standard(0xb9a887, { roughness: 0.72 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 4.8), standard(COLORS.concrete, { roughness: 0.94 }));
  pad.position.set(1.1, 0.09, -1.0);
  pad.receiveShadow = true;
  pad.userData.noPick = true;
  group.add(pad);
  for (const [x, z, w, d] of [[1.1, -3.4, 7.6, 0.14], [1.1, 1.4, 7.6, 0.14], [-2.7, -1.0, 0.14, 4.8], [4.9, -1.0, 0.14, 4.8]]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), standard(COLORS.concreteDark, { roughness: 0.95 }));
    curb.position.set(x, 0.2, z);
    curb.userData.noPick = true;
    group.add(curb);
  }

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 1.25), dark);
  base.position.y = 0.26;
  group.add(base);

  const tank = new THREE.Mesh(roundedBoxGeometry(1.86, 1.22, 1.12, 0.05), tankMaterial);
  tank.position.y = 0.96;
  tank.castShadow = true;
  tank.receiveShadow = true;
  group.add(tank);
  markDetail(tank, "main-transformer", { shell: true, start: 0, end: 0.46 });

  const lid = new THREE.Mesh(roundedBoxGeometry(1.96, 0.08, 1.2, 0.03), dark);
  lid.position.y = 1.6;
  group.add(lid);
  markDetail(lid, "main-transformer", { offset: [0, 0.9, 0], shell: true, start: 0.02, end: 0.4 });

  for (const side of [-1, 1]) {
    const bank = new THREE.Group();
    group.add(bank);
    for (let index = 0; index < 5; index += 1) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.9, 0.12), copper);
      fin.position.set(side * 0.99, 0.92, -0.42 + index * 0.21);
      bank.add(fin);
    }
    for (const y of [0.42, 1.42]) {
      const header = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8), copper);
      header.rotation.x = Math.PI / 2;
      header.position.set(side * 1.02, y, 0);
      bank.add(header);
    }
    markDetail(bank, "main-transformer", { offset: [side * 0.55, 0, 0], start: 0.34, end: 0.8 });
  }

  const conservator = new THREE.Group();
  group.add(conservator);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.25, 18), tankMaterial);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 2.16, -0.32);
  conservator.add(drum);
  for (const x of [-0.45, 0.45]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.54, 8), dark);
    pipe.position.set(x, 1.82, -0.32);
    conservator.add(pipe);
  }
  markDetail(conservator, "main-transformer", { offset: [0, 0.98, -0.08], start: 0.2, end: 0.62 });

  for (let index = 0; index < 3; index += 1) {
    const bushing = createBushing(1.3, 0.12, porcelain, porcelain, 5);
    bushing.position.set(-0.55 + index * 0.55, 1.64, 0.12);
    group.add(bushing);
    markDetail(bushing, "main-transformer", { offset: [0, 0.7, 0], start: 0.26 + index * 0.025, end: 0.72 });
  }
  for (let index = 0; index < 3; index += 1) {
    const bushing = createBushing(0.55, 0.075, porcelain, porcelain, 3);
    bushing.position.set(-0.5 + index * 0.5, 1.64, -0.82);
    group.add(bushing);
    markDetail(bushing, "main-transformer", { offset: [0, 0.48, -0.12], start: 0.3 + index * 0.025, end: 0.76 });
  }

  const control = new THREE.Mesh(roundedBoxGeometry(0.42, 0.75, 0.32, 0.03), metal(0x74867a));
  control.position.set(1.22, 0.62, 0.5);
  control.castShadow = true;
  group.add(control);
  markDetail(control, "main-transformer", { offset: [0.5, 0.08, 0], start: 0.32, end: 0.72 });

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.46),
    new THREE.MeshBasicMaterial({ map: textTexture({ title: "220 kV", subtitle: "MAIN TRANSFORMER", width: 512, height: 256, color: "#f2fbf5", accent: "#9fe870" }), transparent: true, toneMapped: false })
  );
  sign.position.set(-0.2, 1.05, 0.57);
  group.add(sign);
  markDetail(sign, "main-transformer", { shell: true, start: 0.06, end: 0.42 });

  const core = createCoreAssembly({ width: 1.15, height: 0.78, depth: 0.42, material: coreMaterial, accent: coreAccent });
  core.position.set(0, 1.02, -0.02);
  group.add(core);
  markDetail(core, "main-transformer", { offset: [0, 0.58, 0.14], start: 0.18, end: 0.68 });

  for (const [index, x] of [-0.52, 0, 0.52].entries()) {
    const coil = createCoilAssembly({ radius: 0.26, height: 0.6, material: copper, insulation });
    coil.position.set(x, 1.02, 0.02);
    group.add(coil);
    markDetail(coil, "main-transformer", { offset: [x * 1.1, 0.22, 0.34], start: 0.3 + index * 0.035, end: 0.82 });
  }

  const tap = new THREE.Group();
  tap.position.set(0.7, 0.9, 0.28);
  const tapBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.34, 12), dark);
  tap.add(tapBody);
  for (let index = 0; index < 6; index += 1) {
    const contact = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 12), copper);
    contact.position.y = -0.12 + index * 0.048;
    tap.add(contact);
  }
  group.add(tap);
  markDetail(tap, "main-transformer", { offset: [0.46, 0.24, 0.28], start: 0.34, end: 0.78 });

  const fan = createDetailFan({ radius: 0.2, material: metal(COLORS.steelDark), hubMaterial: metal(COLORS.steelLight) });
  fan.position.set(-0.82, 0.48, 0.58);
  group.add(fan);
  fan.userData.rotor.userData.detailSpin = { key: "main-transformer", axis: "z", speed: 4.5 };
  markDetail(fan, "main-transformer", { offset: [-0.18, 0.08, 0.2], start: 0.36, end: 0.8 });

  return group;
}

function createHVSwitchgear() {
  const group = new THREE.Group();
  const steel = metal(COLORS.steel, { roughness: 0.45 });
  const dark = metal(COLORS.steelDark, { roughness: 0.55 });
  const porcelain = standard(COLORS.porcelain, { roughness: 0.32 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 4.2), dark);
  frame.position.set(0, 0.12, 0);
  frame.castShadow = true;
  group.add(frame);

  for (let index = 0; index < 3; index += 1) {
    const z = -1.25 + index * 1.25;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 12), dark);
    base.position.set(0, 0.28, z);
    group.add(base);
    for (let disc = 0; disc < 4; disc += 1) {
      const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 12), porcelain);
      insulator.position.set(0, 0.46 + disc * 0.2, z);
      group.add(insulator);
    }
    const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.72, 16), steel);
    chamber.position.set(0, 1.46, z);
    group.add(chamber);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), steel);
    cap.position.set(0, 1.84, z);
    group.add(cap);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), steel);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.3, 1.62, z);
    group.add(arm);
  }

  const cabinet = new THREE.Mesh(roundedBoxGeometry(0.38, 0.9, 0.5, 0.03), metal(0x73877a));
  cabinet.position.set(0.65, 0.62, -1.9);
  cabinet.castShadow = true;
  group.add(cabinet);

  return group;
}

function latticeColumnBeams(centerZ, height, baseHalf, topHalf, levels) {
  const beams = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let previous = corners.map(([sx, sz]) => V(sx * baseHalf, 0, centerZ + sz * baseHalf));
  for (let level = 1; level <= levels; level += 1) {
    const t = level / levels;
    const half = baseHalf + (topHalf - baseHalf) * t;
    const current = corners.map(([sx, sz]) => V(sx * half, height * t, centerZ + sz * half));
    for (let index = 0; index < 4; index += 1) {
      const next = (index + 1) % 4;
      beams.push([previous[index], current[index], 0.04]);
      beams.push([current[index], current[next], 0.028]);
      beams.push([previous[index], current[next], 0.022]);
      beams.push([previous[next], current[index], 0.022]);
    }
    previous = current;
  }
  return beams;
}

function createInsulatorString(topPosition, count = 5, discRadius = 0.13, spacing = 0.11) {
  const group = new THREE.Group();
  const material = standard(COLORS.insulator, { roughness: 0.35, metalness: 0.08 });
  const capMaterial = metal(COLORS.steelLight);
  group.position.copy(topPosition);
  for (let index = 0; index < count; index += 1) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(discRadius, discRadius * 0.92, 0.035, 12), material);
    disc.position.y = -0.04 - index * spacing;
    group.add(disc);
  }
  const topCap = new THREE.Mesh(new THREE.SphereGeometry(discRadius * 0.35, 8, 6), capMaterial);
  topCap.position.y = 0.02;
  group.add(topCap);
  const bottomCap = new THREE.Mesh(new THREE.SphereGeometry(discRadius * 0.32, 8, 6), capMaterial);
  bottomCap.position.y = -0.06 - count * spacing;
  group.add(bottomCap);
  return { group, bottom: new THREE.Vector3(topPosition.x, topPosition.y - 0.08 - count * spacing, topPosition.z) };
}

function createGantry() {
  const group = new THREE.Group();
  const steel = metal(COLORS.steel, { roughness: 0.42, metalness: 0.55 });
  const beams = [];
  for (const z of [-1.5, 1.5]) {
    beams.push(...latticeColumnBeams(z, 5.15, 0.34, 0.2, 4));
  }
  for (const y of [4.92, 5.16]) {
    beams.push([V(0, y, -1.5), V(0, y, 1.5), 0.048]);
    beams.push([V(0, y, -1.5), V(0, y, 0), 0.04]);
    beams.push([V(0, y, 0), V(0, y, 1.5), 0.04]);
  }
  for (let index = 0; index < 4; index += 1) {
    const z0 = -1.5 + index * 0.75;
    const z1 = z0 + 0.75;
    beams.push([V(0, 5.16, z0), V(0, 4.92, z1), 0.025]);
    beams.push([V(0, 4.92, z0), V(0, 5.16, z1), 0.025]);
  }
  group.add(mergeBeams(beams, steel, 5));

  const insulators = new THREE.Group();
  const bottoms = [];
  for (const z of [-0.9, 0, 0.9]) {
    const top = V(0, 5.18, z);
    const string = createInsulatorString(top, 5, 0.13, 0.11);
    insulators.add(string.group);
    bottoms.push(string.bottom);
  }
  group.add(insulators);
  return { group, bottoms };
}

function createPylon({ scale = 1, detail = 1 } = {}) {
  const group = new THREE.Group();
  const steel = metal(COLORS.steel, { roughness: 0.46, metalness: 0.5 });
  const baseHalf = 1.36;
  const height = 11.2;
  const levels = detail > 0.8 ? 9 : 6;
  const beams = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let previous = corners.map(([sx, sz]) => V(sx * baseHalf, 0, sz * baseHalf));
  for (let level = 1; level <= levels; level += 1) {
    const t = level / levels;
    const half = baseHalf + (0.44 - baseHalf) * t;
    const current = corners.map(([sx, sz]) => V(sx * half, height * t, sz * half));
    for (let index = 0; index < 4; index += 1) {
      const next = (index + 1) % 4;
      beams.push([previous[index], current[index], 0.055]);
      beams.push([current[index], current[next], 0.035]);
      beams.push([previous[index], current[next], 0.028]);
      beams.push([previous[next], current[index], 0.028]);
    }
    previous = current;
  }

  const arms = [
    { y: 7.55, half: 2.35 },
    { y: 8.8, half: 1.85 },
    { y: 10.05, half: 1.42 }
  ];
  for (const arm of arms) {
    for (const side of [-1, 1]) {
      const tip = V(0, arm.y, side * arm.half);
      beams.push([V(0, arm.y - 0.55, 0), tip, 0.05]);
      beams.push([V(0, arm.y - 1.25, 0), tip, 0.035]);
      beams.push([V(0, arm.y, side * 0.42), V(0, arm.y, side * arm.half), 0.04]);
      beams.push([tip, V(0, arm.y - 0.55, side * 0.42), 0.022]);
    }
  }
  beams.push([V(0, height - 0.2, 0), V(0, height + 0.85, 0), 0.045]);
  beams.push([V(0, height + 0.62, -0.7), V(0, height + 0.62, 0.7), 0.03]);
  group.add(mergeBeams(beams, steel, 5));

  const footings = new THREE.Group();
  const concrete = standard(COLORS.concrete, { roughness: 0.94 });
  const footingsList = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const footing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.46), concrete);
      footing.position.set(sx * baseHalf, 0.13, sz * baseHalf);
      footing.castShadow = true;
      footings.add(footing);
      footingsList.push(footing);
    }
  }
  group.add(footings);

  const insulators = new THREE.Group();
  const attachments = [];
  for (const arm of arms) {
    for (const side of [-1, 1]) {
      const top = V(0, arm.y, side * arm.half);
      const string = createInsulatorString(top, detail > 0.8 ? 6 : 4, 0.14, 0.115);
      insulators.add(string.group);
      attachments.push({ side, y: arm.y, point: string.bottom.clone() });
    }
  }
  group.add(insulators);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xff5d4f, emissive: 0xff2e21, emissiveIntensity: 2.2 })
  );
  beacon.position.set(0, height + 0.92, 0);
  group.add(beacon);

  group.scale.setScalar(scale);
  return { group, attachments, beacon };
}

function transformPoint(point, position, scale) {
  return point.clone().multiplyScalar(scale).add(position);
}

function createTransmission(scene, registry, gantryBottoms, pylonA, pylonB) {
  const gantryWorld = PLANT_LAYOUT.gantry;
  const conductorStart = gantryBottoms.map((point) => point.clone().add(V(gantryWorld.x, 0, gantryWorld.z)));
  const nearA = pylonA.attachments
    .filter((entry) => entry.side === 1)
    .sort((a, b) => a.y - b.y)
    .map((entry) => transformPoint(entry.point, PLANT_LAYOUT.pylon, 1));
  const farA = pylonA.attachments
    .filter((entry) => entry.side === -1)
    .sort((a, b) => a.y - b.y)
    .map((entry) => transformPoint(entry.point, PLANT_LAYOUT.pylon, 1));
  const nearB = pylonB.attachments
    .filter((entry) => entry.side === 1)
    .sort((a, b) => a.y - b.y)
    .map((entry) => transformPoint(entry.point, PLANT_LAYOUT.pylon2, 0.68));
  const farB = pylonB.attachments
    .filter((entry) => entry.side === -1)
    .sort((a, b) => a.y - b.y)
    .map((entry) => transformPoint(entry.point, PLANT_LAYOUT.pylon2, 0.68));

  const conductorMaterial = new THREE.MeshStandardMaterial({
    color: 0x5d8d7d,
    emissive: 0x1c5a45,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    metalness: 0.4
  });
  const geometries = [];
  const curves = [];
  const addCurve = (from, to, sag, radius = 0.023) => {
    const points = saggingPoints(from, to, sag, 16);
    curves.push({ points, from, to });
    geometries.push(tubeGeometry(points, radius, 60, 5));
  };
  const count = Math.min(3, conductorStart.length, nearA.length, farA.length, nearB.length);
  const gridTarget = PLANT_LAYOUT.grid.clone();
  for (let index = 0; index < count; index += 1) {
    addCurve(conductorStart[index], nearA[index], 0.65);
    addCurve(farA[index], nearB[index], 0.9);
    addCurve(farB[index], V(gridTarget.x - 0.2, gridTarget.y + (index - 1) * 0.7, gridTarget.z + (index - 1) * 0.7), 1.05);
  }

  const earthMaterial = new THREE.MeshStandardMaterial({ color: 0x3d5d52, roughness: 0.6, metalness: 0.3 });
  const earthGeometries = [];
  const addEarth = (from, to, sag) => {
    const points = saggingPoints(from, to, sag, 14);
    earthGeometries.push(tubeGeometry(points, 0.016, 40, 4));
  };
  addEarth(V(PLANT_LAYOUT.pylon.x, 12.05, -5), V(PLANT_LAYOUT.pylon2.x, 8.18, -16), 0.7);
  addEarth(V(PLANT_LAYOUT.pylon2.x, 8.18, -16), V(PLANT_LAYOUT.grid.x, 8.7, -21), 0.6);

  const conductorMesh = mergeMeshGeometries(geometries, conductorMaterial);
  const earthMesh = mergeMeshGeometries(earthGeometries, earthMaterial);
  const lineGroup = new THREE.Group();
  lineGroup.add(conductorMesh, earthMesh);
  scene.add(lineGroup);
  registry.add("transmission-line", { object: lineGroup }, { label: [17.5, 8.0, -2.8] });

  return { group: lineGroup, curves, starts: conductorStart, ends: nearA };
}

function createGridNode() {
  const group = new THREE.Group();
  const tint = COLORS.greenGlow;
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: tint,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.035, 8, 64), ringMaterial);
  ring.rotation.y = Math.PI / 2;
  group.add(ring);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.025, 8, 48), ringMaterial.clone());
  innerRing.material.opacity = 0.5;
  innerRing.rotation.y = Math.PI / 2;
  innerRing.position.x = 0.2;
  group.add(innerRing);

  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 0.05), ringMaterial.clone());
    bar.material.opacity = 0.7;
    bar.position.set(0, Math.sin(angle) * 1.6, Math.cos(angle) * 1.6);
    group.add(bar);
  }

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.16, 7.8, 8),
    new THREE.MeshBasicMaterial({
      color: tint,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    })
  );
  beam.position.set(0, -3.9, 0);
  group.add(beam);

  const base = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.45, 64),
    new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = -7.78;
  group.add(base);

  return group;
}

export function createPlant(scene, registry) {
  const metMast = createMetMast();
  metMast.group.position.copy(PLANT_LAYOUT.metMast);
  scene.add(metMast.group);
  registry.add("met-mast", { object: metMast.group }, { label: [-17.2, 5.9, 8.2] });

  const boxTransformer = createBoxTransformer();
  boxTransformer.position.copy(PLANT_LAYOUT.boxTransformer).add(V(-0.2, 0, 0.25));
  scene.add(boxTransformer);
  registry.add("box-transformer", { object: boxTransformer, explode: [0, 1.2, 0.8] }, {
    label: [-6.4, 2.0, 5.0],
    focus: [-6.4, 0.8, 4.9],
    focusRadius: 1.3
  });

  const collector = createCollector(registry);

  const mainTransformer = createMainTransformer();
  mainTransformer.position.copy(PLANT_LAYOUT.substation);
  scene.add(mainTransformer);
  registry.add("main-transformer", { object: mainTransformer, explode: [0, 1.3, 0.9] }, {
    label: [7.6, 3.1, 2.5],
    focus: [7.6, 1.4, 2.5],
    focusRadius: 2.0
  });

  const switchgear = createHVSwitchgear();
  switchgear.position.set(10.3, 0, 2.3);
  scene.add(switchgear);
  registry.add("hv-switchgear", { object: switchgear, explode: [0, 1.1, 1.4] }, { label: [10.3, 2.5, 2.3], focus: [10.3, 1.3, 2.3], focusRadius: 1.4 });

  const controlRoom = new THREE.Group();
  const wallMaterial = standard(0x9aaba0, { roughness: 0.78, metalness: 0.1 });
  const roofMaterial = metal(COLORS.steelDark, { roughness: 0.55 });
  const room = new THREE.Mesh(roundedBoxGeometry(2.35, 1.5, 1.55, 0.04), wallMaterial);
  room.position.set(6.7, 0.75, -0.45);
  room.castShadow = true;
  room.receiveShadow = true;
  controlRoom.add(room);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 1.7), roofMaterial);
  roof.position.set(6.7, 1.55, -0.45);
  roof.castShadow = true;
  controlRoom.add(roof);
  const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xbfeadd, transparent: true, opacity: 0.65, toneMapped: false });
  for (let index = 0; index < 3; index += 1) {
    const window = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), windowMaterial);
    window.position.set(5.9 + index * 0.55, 0.95, 0.335);
    controlRoom.add(window);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.03), metal(COLORS.steel));
  door.position.set(7.85, 0.55, 0.34);
  controlRoom.add(door);
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.5), metal(COLORS.steelLight));
  hvac.position.set(6.0, 1.75, -0.7);
  controlRoom.add(hvac);
  const roomSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.24),
    new THREE.MeshBasicMaterial({ map: textTexture({ title: "中控楼", subtitle: "CONTROL", width: 512, height: 200, color: "#f2fbf5", accent: "#9fe870" }), transparent: true, toneMapped: false })
  );
  roomSign.position.set(7.1, 1.36, 0.335);
  controlRoom.add(roomSign);
  scene.add(controlRoom);
  registry.add("control-room", { object: controlRoom, explode: [0, 1.0, 1.0] }, { label: [6.7, 2.1, -0.4] });

  const gantry = createGantry();
  gantry.group.position.copy(PLANT_LAYOUT.gantry);
  scene.add(gantry.group);
  registry.add("gantry", { object: gantry.group, explode: [0, 0.6, 1.6] }, { label: [12.0, 5.7, 1.5], focus: [12, 2.8, 1.5], focusRadius: 2.6 });

  const pylonA = createPylon({ detail: 1 });
  const pylonGroupA = new THREE.Group();
  pylonGroupA.position.copy(PLANT_LAYOUT.pylon);
  pylonGroupA.add(pylonA.group);
  scene.add(pylonGroupA);

  const pylonB = createPylon({ scale: 0.68, detail: 0.6 });
  const pylonGroupB = new THREE.Group();
  pylonGroupB.position.copy(PLANT_LAYOUT.pylon2);
  pylonGroupB.add(pylonB.group);
  scene.add(pylonGroupB);
  registry.add("pylon", [pylonGroupA, pylonGroupB], {
    label: [22, 12.4, -5],
    focus: [24, 6, -6.5],
    focusRadius: 7.5
  });

  const transmission = createTransmission(scene, registry, gantry.bottoms, pylonA, pylonB);

  const gridNode = createGridNode();
  gridNode.position.copy(PLANT_LAYOUT.grid);
  scene.add(gridNode);
  registry.add("grid", { object: gridNode }, { label: [39, 10.5, -21] });

  return {
    metMast,
    boxTransformer,
    collector,
    mainTransformer,
    switchgear,
    controlRoom,
    gantry,
    pylonA,
    pylonB,
    transmission,
    gridNode,
    flow: {
      gantry: gantry.bottoms.map((point) => point.clone().add(V(PLANT_LAYOUT.gantry.x, 0, PLANT_LAYOUT.gantry.z))),
      pylonNear: transmission.ends,
      collector: PLANT_LAYOUT.collector.map((point) => point.clone()),
      grid: PLANT_LAYOUT.grid.clone()
    }
  };
}
