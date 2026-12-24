import mysql from 'mysql2/promise';
import 'dotenv/config';
import { simulateFarm, normalizeCurve } from '../shared/simulation.js';

const c = await mysql.createConnection({
  host: process.env.MYSQL_HOST, user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE,
});
const [modelsRaw] = await c.query('SELECT * FROM turbine_model WHERE status=1');
const [sitesRaw] = await c.query('SELECT * FROM turbine_site ORDER BY sort_order');
const [records] = await c.query('SELECT * FROM simulation_record ORDER BY id');

const models = modelsRaw.map((m) => ({
  id: m.id, code: m.code, name: m.name,
  ratedPower: Number(m.rated_power_kw), rotorDiameter: Number(m.rotor_diameter_m),
  hubHeight: Number(m.hub_height_m), cutInSpeed: Number(m.cut_in_ms),
  ratedWindSpeed: Number(m.rated_wind_ms), cutOutSpeed: Number(m.cut_out_ms),
  ratedSpeed: Number(m.rpm_rated), powerCurve: normalizeCurve(m.power_curve),
}));
const sites = sitesRaw.map((s) => ({
  code: s.code, name: s.code, lineId: s.line_code, x: Number(s.x_m), z: Number(s.z_m),
  hubHeight: Number(models.find((m) => m.id === s.model_id)?.hubHeight || 80),
  modelId: s.model_id,
}));

for (const rec of records) {
  const params = typeof rec.params === 'string' ? JSON.parse(rec.params) : rec.params;
  const expected = typeof rec.result === 'string' ? JSON.parse(rec.result) : rec.result;
  const overrides = {};
  for (const t of params.turbines || []) overrides[t.code] = { enabled: t.enabled, faultCode: t.faultCode };
  const actual = simulateFarm({
    windSpeed: Number(rec.wind_speed), windDir: Number(rec.wind_dir),
    sites, models, turbineOverrides: overrides,
    lineCapacityOverride: params.lineCapacityOverride || {},
  });
  console.log(`\n=== record ${rec.id} ${rec.scenario_code} ===`);
  console.log('farm', actual.farmPower, 'expected', Number(rec.farm_power_kw), 'delta', (actual.farmPower - Number(rec.farm_power_kw)).toFixed(2));
  console.log('CF', actual.capacityFactor, 'expected', Number(rec.capacity_factor));
  console.log('energy', actual.energyKwh, 'expected', Number(rec.energy_kwh));
  const rows = actual.turbines.map((t) => {
    const e = expected.turbines.find((x) => x.siteId === t.siteId);
    return {
      id: t.siteId, wind: t.effectiveWind, eWind: e.effectiveWind,
      loss: t.wakeLoss, eLoss: e.wakeLoss, power: t.power, ePower: e.power,
    };
  });
  console.table(rows);
  console.log('lines', actual.lines.map((l) => `${l.id}:${l.power}/${l.capacity}@${(l.loadRate * 100).toFixed(1)}%`).join(' '));
  console.log('expected lines', JSON.stringify(expected.lines));
}
await c.end();
