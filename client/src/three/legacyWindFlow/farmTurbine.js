import * as THREE from "three";
import { createRegistry } from "./registry.js";
import { createTurbine } from "./turbine.js";

/**
 * The farm overview and the single-turbine demonstrator use the same source
 * model.  The overview keeps one hidden prototype and clones it for each site
 * so geometry and materials remain shared on the GPU.
 */
export function createFarmTurbinePrototype() {
  const prototype = new THREE.Group();
  const registry = createRegistry();
  const animation = createTurbine(prototype, registry);
  animation.rotorPivot.name = "farm-turbine-rotor";
  return prototype;
}

export function createFarmTurbineInstance(prototype, site, model, terrainY = 0) {
  const rotorDiameter = Number(model?.rotorDiameter) || 100;
  // createTurbine's three blade tips span roughly 10.28 model units.
  const scale = rotorDiameter / 10.28;
  const root = new THREE.Group();
  root.name = `farm-turbine-${site.code}`;
  root.position.set(Number(site.x) || 0, terrainY, Number(site.z) || 0);

  const modelRoot = prototype.clone(true);
  modelRoot.scale.setScalar(scale);
  // The demonstrator is authored around X = -9. Move that local origin to
  // the farm site's coordinate while preserving the exact model proportions.
  modelRoot.position.x = 9 * scale;
  root.add(modelRoot);
  root.userData.code = site.code;
  root.userData.site = site;
  root.traverse((object) => {
    object.userData.rootCode = site.code;
  });

  const rotor = modelRoot.getObjectByName("farm-turbine-rotor");
  return {
    root,
    rotor,
    scale,
    // This is an absolute scene Y value, used by wake lines.
    hubHeight: terrainY + 8.18 * scale,
  };
}
