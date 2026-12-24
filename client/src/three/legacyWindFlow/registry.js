import * as THREE from "three";

/**
 * 把场景中的网格分组登记为“可拆解部件”。
 * 一个部件可以包含多个对象（例如三支叶片、三段塔筒），每段拥有自己的拆解位移。
 */
export function createRegistry() {
  const parts = new Map();
  const allMeshes = [];

  function add(key, entries, options = {}) {
    const candidates = Array.isArray(entries) ? entries : [entries];
    let part = parts.get(key);
    if (!part) {
      part = {
        key,
        objects: [],
        materials: new Set(),
        meshes: [],
        label: options.label ? new THREE.Vector3(...options.label) : null,
        focus: options.focus ? new THREE.Vector3(...options.focus) : null,
        focusRadius: options.focusRadius || 0,
        pickable: options.pickable !== false,
        ghost: options.ghost || null,
        box: new THREE.Box3(),
        center: new THREE.Vector3(),
        radius: 1
      };
      parts.set(key, part);
    }

    for (const candidate of candidates) {
      const object = candidate.object || candidate;
      if (!object) continue;
      const explode = candidate.explode ? new THREE.Vector3(...candidate.explode) : new THREE.Vector3();
      object.userData.partKey = key;
      object.userData.basePosition = object.position.clone();
      object.userData.explodeOffset = explode.clone();
      part.objects.push({ object, base: object.position.clone(), explode });
      if (options.label && !part.label) part.label = new THREE.Vector3(...options.label);
      if (options.focus && !part.focus) part.focus = new THREE.Vector3(...options.focus);
      if (options.focusRadius) part.focusRadius = options.focusRadius;

      object.traverse((child) => {
        if (!child.isMesh) return;
        child.userData.partKey = key;
        if (child.userData.shell) child.userData.pickPriority = 0;
        else if (child.userData.pickPriority === undefined) child.userData.pickPriority = 1;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          if (!material) continue;
          part.materials.add(material);
          if (material.emissive) {
            const baseEmissive = material.emissive.clone();
            const hasEmissive = baseEmissive.r + baseEmissive.g + baseEmissive.b > 0.0001;
            material.userData.baseEmissive = baseEmissive;
            material.userData.baseEmissiveIntensity = hasEmissive ? (material.emissiveIntensity ?? 0) : 0;
          }
        }
        if (part.pickable && !child.userData.noPick) {
          part.meshes.push(child);
          allMeshes.push(child);
        }
      });
    }
    return part;
  }

  function finalize() {
    for (const part of parts.values()) {
      part.box.makeEmpty();
      for (const { object } of part.objects) {
        object.updateWorldMatrix(true, true);
        const box = new THREE.Box3().setFromObject(object);
        if (!box.isEmpty()) part.box.union(box);
      }
      if (part.box.isEmpty()) {
        const anchor = part.label || part.focus || new THREE.Vector3();
        part.box.setFromCenterAndSize(anchor, new THREE.Vector3(0.4, 0.4, 0.4));
      }
      part.box.getCenter(part.center);
      const size = part.box.getSize(new THREE.Vector3());
      part.radius = Math.max(0.2, size.length() * 0.5);
      if (!part.label) part.label = part.center.clone();
      if (!part.focus) part.focus = part.center.clone();
      if (!part.focusRadius) part.focusRadius = part.radius;

      const anchorTarget = part.objects[0]?.object;
      if (anchorTarget) {
        anchorTarget.updateWorldMatrix(true, true);
        const local = part.label.clone();
        anchorTarget.worldToLocal(local);
        const anchor = new THREE.Object3D();
        anchor.position.copy(local);
        anchorTarget.add(anchor);
        part.labelAnchor = anchor;
      } else {
        const anchor = new THREE.Object3D();
        anchor.position.copy(part.label);
        part.labelAnchor = anchor;
      }
    }
    return parts;
  }

  return { parts, add, finalize, allMeshes };
}
