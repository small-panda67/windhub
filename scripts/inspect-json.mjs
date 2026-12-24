import mysql from 'mysql2/promise';
import 'dotenv/config';
const c = await mysql.createConnection({host:process.env.MYSQL_HOST,user:process.env.MYSQL_USER,password:process.env.MYSQL_PASSWORD,database:process.env.MYSQL_DATABASE,charset:'utf8mb4'});
const [records] = await c.query('SELECT id, params, result, farm_power_kw, capacity_factor, energy_kwh FROM simulation_record ORDER BY id');
for (const r of records) {
  console.log('\n=== RECORD', r.id, '===');
  console.log('PARAMS', typeof r.params, r.params);
  console.log('RESULT', typeof r.result);
  const result = typeof r.result === 'string' ? JSON.parse(r.result) : r.result;
  console.dir(result, { depth: 6, maxArrayLength: 20 });
}
const [alarms] = await c.query('SELECT id,detail FROM alarm_log ORDER BY id');
for (const a of alarms) console.log('\nALARM', a.id, a.detail);
await c.end();
