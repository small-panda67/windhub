import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const c = await mysql.createConnection({
  host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT),
  user: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE, charset: 'utf8mb4'
});

const [ex] = await c.query('SELECT id,slug,title,status,featured,LENGTH(content) len,cover_key,cover_palette,category_id FROM exhibit ORDER BY id');
console.log('EXHIBITS');
console.table(ex);

const [cats] = await c.query('SELECT id,slug,name,icon_key FROM category ORDER BY id');
console.log('CATEGORIES'); console.table(cats);

const [arts] = await c.query('SELECT id,slug,title,status,LENGTH(content) len FROM knowledge_article ORDER BY id');
console.log('ARTICLES'); console.table(arts);

const [models] = await c.query('SELECT id,code,name,rated_power_kw,rotor_diameter_m,hub_height_m,cut_in_ms,rated_wind_ms,cut_out_ms,rpm_rated,generator_type,power_curve FROM turbine_model');
console.log('MODELS'); console.dir(models, { depth: 3 });

const [sites] = await c.query('SELECT id,code,model_id,line_code,x_m,z_m,enabled,fault_code FROM turbine_site ORDER BY id');
console.log('SITES'); console.table(sites);

const [parts] = await c.query('SELECT id,code,name,category,position_desc,sort_order,specs FROM turbine_part ORDER BY sort_order');
console.log('PARTS'); console.table(parts.map(p => ({...p, specs: JSON.stringify(p.specs)})));

const [settings] = await c.query('SELECT setting_key,setting_value,description FROM site_setting ORDER BY id');
console.log('SETTINGS'); console.table(settings);

const [records] = await c.query('SELECT id,scenario_code,title,wind_speed,wind_dir,farm_power_kw,capacity_factor,energy_kwh,source,created_at FROM simulation_record ORDER BY id');
console.log('RECORDS'); console.table(records);

const [alarms] = await c.query('SELECT id,level,type,target,message,status FROM alarm_log ORDER BY id');
console.log('ALARMS'); console.table(alarms);

const [admins] = await c.query('SELECT username,password_hash,role FROM admin_user');
for (const a of admins) console.log(a.username, a.role, 'Wind@2027 =>', await bcrypt.compare('Wind@2027', a.password_hash));

const [[sample]] = await c.query('SELECT title,content FROM exhibit WHERE id=1');
console.log('SAMPLE CONTENT', sample.title, sample.content.slice(0, 180));

await c.end();
