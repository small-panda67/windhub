import { describe, expect, it } from 'vitest';
import {
  hubWindSpeed,
  powerFromCurve,
  simulateFarm,
  thrustCoefficient,
  windVector,
} from '../shared/simulation.js';

const model = {
  id: 1,
  code: 'WH-2000',
  name: '示例 2.0 MW',
  ratedPower: 2000,
  rotorDiameter: 100,
  hubHeight: 80,
  cutInSpeed: 3,
  ratedSpeed: 12,
  cutOutSpeed: 25,
  powerCurve: [
    [0, 0],
    [3, 0],
    [6, 420],
    [9, 1180],
    [10.5, 1900],
    [12, 2000],
    [25, 2000],
    [25.01, 0],
  ],
};

const sites = [
  { code: 'T01', name: 'T01', lineId: 'A', x: -420, z: -320, modelId: 1, hubHeight: 80, enabled: true },
  { code: 'T02', name: 'T02', lineId: 'A', x: 0, z: -320, modelId: 1, hubHeight: 80, enabled: true },
  { code: 'T03', name: 'T03', lineId: 'A', x: 420, z: -320, modelId: 1, hubHeight: 80, enabled: true },
];

describe('wind model', () => {
  it('applies the 0.14 wind shear exponent', () => {
    expect(hubWindSpeed(9, 80)).toBeCloseTo(12.04, 2);
    expect(hubWindSpeed(9, 100, 0)).toBeCloseTo(9, 5);
  });

  it('converts wind direction into a flow vector', () => {
    const v = windVector(270);
    expect(v.x).toBeCloseTo(1, 5);
    expect(v.z).toBeCloseTo(0, 5);
  });

  it('uses a smooth thrust-coefficient curve', () => {
    expect(thrustCoefficient(3)).toBeGreaterThan(0.7);
    expect(thrustCoefficient(9)).toBeCloseTo(0.65, 2);
    expect(thrustCoefficient(25)).toBeLessThanOrEqual(0.2);
  });

  it('interpolates the power curve and clamps at rated power', () => {
    expect(powerFromCurve(model.powerCurve, 4.5)).toBeGreaterThan(0);
    expect(powerFromCurve(model.powerCurve, 12)).toBe(2000);
    expect(powerFromCurve(model.powerCurve, 26)).toBe(0);
  });
});

describe('farm simulation', () => {
  const result = simulateFarm({
    sites,
    models: [model],
    lines: [{ id: 'A', name: 'A 线', capacity: 6600 }],
    windSpeed: 9,
    windDir: 270,
  });

  it('calculates wake losses for a row aligned with the wind', () => {
    const t2 = result.turbines.find((t) => t.siteId === 'T02');
    const t3 = result.turbines.find((t) => t.siteId === 'T03');
    expect(t2.wakeLoss).toBeCloseTo(0.0945, 3);
    expect(t3.wakeLoss).toBeCloseTo(0.1127, 3);
  });

  it('derates downstream power and keeps the upstream turbine at full output', () => {
    expect(result.turbines[0].power).toBe(2000);
    expect(result.turbines[1].power).toBeLessThan(2000);
    expect(result.turbines[2].power).toBeLessThan(result.turbines[1].power);
  });

  it('reports line loading and a stable farm summary', () => {
    expect(result.farmPower).toBeCloseTo(result.turbines.reduce((sum, t) => sum + t.power, 0), 1);
    expect(result.capacityFactor).toBeGreaterThan(0);
    expect(result.energyKwh).toBeCloseTo(result.farmPower / 6, 2);
    expect(result.lines[0].loadRate).toBeGreaterThan(0);
  });

  it('injects a gearbox fault as a stopped turbine and an alarm', () => {
    const faulted = simulateFarm({
      sites,
      models: [model],
      lines: [{ id: 'A', name: 'A 线', capacity: 6600 }],
      windSpeed: 9,
      windDir: 270,
      turbineOverrides: { T02: { faultCode: 'gearbox-overheat' } },
    });
    const t2 = faulted.turbines.find((t) => t.siteId === 'T02');
    expect(t2.state).toBe('fault');
    expect(t2.power).toBe(0);
    expect(faulted.alarms.some((a) => a.type === 'turbine-fault')).toBe(true);
  });

  it('flags line overload when capacity is lowered', () => {
    const overloaded = simulateFarm({
      sites,
      models: [model],
      lines: [{ id: 'A', name: 'A 线', capacity: 3000 }],
      windSpeed: 9,
      windDir: 270,
    });
    expect(overloaded.lines[0].loadRate).toBeGreaterThan(1);
    expect(overloaded.alarms.some((a) => a.type === 'line-overload')).toBe(true);
  });
});



