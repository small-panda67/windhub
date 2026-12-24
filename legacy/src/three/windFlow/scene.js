import { createRegistry } from "./registry.js";
import { createEnvironment } from "./environment.js";
import { createTurbine } from "./turbine.js";
import { createPlant } from "./plant.js";
import { createEnergyFlows } from "./flows.js";

export function createWindScene(scene, { detail = 1, lowQuality = false } = {}) {
  const registry = createRegistry();
  const environment = createEnvironment(scene, { detail: lowQuality ? 0.5 : detail });
  const turbine = createTurbine(scene, registry);
  const plant = createPlant(scene, registry);
  const parts = registry.finalize();
  const flows = createEnergyFlows(scene, plant);

  return {
    registry,
    parts,
    environment,
    turbine,
    plant,
    flows
  };
}
