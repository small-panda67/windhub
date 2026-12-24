// Static data used by the GitHub Pages build. The full application uses the
// Express/MySQL API, while this small catalogue keeps the public showcase
// usable when it is served as a static site.

const categories = [
  { id: 1, slug: 'wind-resource', name: '风与风资源', enName: 'Wind & Resource', iconKey: 'wind', count: 2 },
  { id: 2, slug: 'turbine-structure', name: '机组结构', enName: 'Turbine Anatomy', iconKey: 'turbine', count: 2 },
  { id: 3, slug: 'power-principle', name: '发电原理', enName: 'Power Conversion', iconKey: 'bolt', count: 2 },
  { id: 4, slug: 'farm-grid', name: '风场与电网', enName: 'Farm & Grid', iconKey: 'grid', count: 1 },
  { id: 5, slug: 'om-safety', name: '运维与安全', enName: 'O&M & Safety', iconKey: 'shield', count: 1 },
  { id: 6, slug: 'carbon-future', name: '双碳与未来', enName: 'Carbon & Future', iconKey: 'leaf', count: 1 },
];

const categoryById = Object.fromEntries(categories.map((item) => [item.id, item]));
const categoryBySlug = Object.fromEntries(categories.map((item) => [item.slug, item]));

function withCategory(item) {
  return { ...item, category: categoryById[item.categoryId] };
}

export const exhibits = [
  withCategory({
    id: 1, slug: 'wind-formation', title: '风的来处：从大气环流到风电场选址', categoryId: 1,
    summary: '太阳、地球自转和地形共同塑造风。理解风从哪里来，也就理解了风电场为什么建在山脊和海岸。',
    coverKey: 'contour', coverPalette: 'aurora', tags: ['大气环流', '地形加速'], readMinutes: 6, featured: true, viewCount: 337,
    publishedAt: '2026-11-02 10:00:00', content: '## 风是太阳能的另一种形态\n\n太阳加热地表，温差驱动空气流动，地球自转与地形让风形成不同尺度的节奏。风电场选址要同时考虑风速、湍流、道路与电网。\n\n## 从 10 米到轮毂高度\n\n风速会随高度增加。工程师用风切变模型把测风塔记录换算到机组轮毂高度，再结合功率曲线估计年发电量。',
  }),
  withCategory({
    id: 2, slug: 'wind-measurement', title: '一座测风塔的 365 天：风资源测量与功率预测', categoryId: 1,
    summary: '测风塔记录风速、风向与湍流，工程师再把这些数字翻译成年发电量与次日功率预测。',
    coverKey: 'radar', coverPalette: 'tide', tags: ['测风塔', '功率预测'], readMinutes: 7, featured: true, viewCount: 374,
    publishedAt: '2026-11-05 10:00:00', content: '## 一根塔要站满 365 天\n\n完整的一年数据才能覆盖季节变化。风速、风向、温度和湍流被采集器按时间间隔记录，经过质量筛查后进入长期订正。\n\n## 把风画成图\n\n风玫瑰展示主导风向，威布尔分布描述风速频率，功率曲线则把风速转换为电功率。',
  }),
  withCategory({
    id: 3, slug: 'three-drivetrains', title: '三种风机，三种脾气：双馈、直驱与半直驱', categoryId: 2,
    summary: '传动链的不同选择，决定了风机的转速、变流器容量、成本与维护方式。',
    coverKey: 'blueprint', coverPalette: 'graphite', tags: ['齿轮箱', '直驱'], readMinutes: 6, featured: true, viewCount: 291,
    publishedAt: '2026-11-08 10:00:00', content: '## 扭矩的三条路线\n\n双馈机组用齿轮箱增速，直驱机组把发电机做得更大，半直驱在两者之间取平衡。没有绝对优劣，只有与风区、运输和运维条件相匹配的工程选择。',
  }),
  withCategory({
    id: 4, slug: 'power-chain', title: '从叶片到插座：一度电走过的五次转换', categoryId: 3,
    summary: '风的动能经过叶片、主轴、发电机、变流器和升压站，最终成为可计量的电。',
    coverKey: 'circuit', coverPalette: 'amber', tags: ['能量转换', '并网'], readMinutes: 5, featured: true, viewCount: 266,
    publishedAt: '2026-11-12 10:00:00', content: '## 一条能量链\n\n叶片提取风能，主轴传递扭矩，发电机完成电磁转换，变流器稳定频率，升压站再把电送入电网。每一步都对应效率、损耗与保护策略。',
  }),
  withCategory({
    id: 5, slug: 'wake-effect', title: '尾流不是一条线：风场布局里的速度亏损', categoryId: 4,
    summary: '上游机组会给下游留下速度更低、湍流更高的尾流。排布机位就是在风能与土地之间做取舍。',
    coverKey: 'stream', coverPalette: 'blue', tags: ['尾流', '机位布局'], readMinutes: 6, featured: false, viewCount: 198,
    publishedAt: '2026-11-16 10:00:00', content: '## 看不见的风道\n\n尾流会沿主导风向扩散。工程仿真用速度亏损模型估计下游机组的有效风速，再把损失汇总到整场功率。',
  }),
  withCategory({
    id: 6, slug: 'blade-safety', title: '叶片巡检：从裂纹到雷击的安全清单', categoryId: 5,
    summary: '巡检把细小的表面变化挡在故障之前，雷击、覆冰和不平衡都需要被及时识别。',
    coverKey: 'blade', coverPalette: 'ember', tags: ['巡检', '安全'], readMinutes: 5, featured: false, viewCount: 154,
    publishedAt: '2026-11-20 10:00:00', content: '## 让机组长期可靠地转\n\n视觉巡检、振动监测与油液分析共同构成运维闭环。发现异常后，机组可以降功率运行或安全停机，避免小问题扩大。',
  }),
];

export const articles = [
  withCategory({
    id: 1, slug: 'wind-power-basics', title: '风功率为什么与风速的三次方有关？', categoryId: 3,
    summary: '从空气质量流量出发，理解 P = ½ρAv³，以及为什么一点风速差异就会带来明显出力变化。',
    coverKey: 'waveform', coverPalette: 'forest', tags: ['风功率', '贝兹极限'], readMinutes: 8, author: '风枢编辑部', viewCount: 612, publishedAt: '2026-11-21 10:00:00',
    content: '## 先看一小块空气\n\n单位时间穿过扫掠面积的空气质量与风速成正比，而每千克空气携带的动能也与风速平方成正比，于是风功率与风速三次方相关。\n\n这也是风电场要重视测风高度、长期风况与尾流损失的原因。',
  }),
  withCategory({
    id: 2, slug: 'turbine-anatomy', title: '拆开一台风机：十个部件各自做什么？', categoryId: 2,
    summary: '叶片、轮毂、主轴、齿轮箱、发电机和塔筒如何协作，把旋转变成稳定电能。',
    coverKey: 'turbine', coverPalette: 'graphite', tags: ['机组结构', '传动链'], readMinutes: 9, author: '风枢编辑部', viewCount: 488, publishedAt: '2026-11-18 10:00:00',
    content: '## 从叶尖到基础\n\n每个部件都承担一段能量转换或安全保护任务。把它们放回同一条传动链，就能看懂一台风机的骨骼。',
  }),
  withCategory({
    id: 3, slug: 'wind-farm-grid', title: '九台机组怎样排队，最后汇入电网？', categoryId: 4,
    summary: '三条集电线路把九台机组的电汇到升压站，再送入更高电压等级的电网。',
    coverKey: 'mesh', coverPalette: 'tide', tags: ['集电线路', '升压站'], readMinutes: 7, author: '风枢编辑部', viewCount: 365, publishedAt: '2026-11-15 10:00:00',
    content: '## 从机组到电网\n\n机组先完成低压侧发电，再由箱变升压。集电线路按机位分组，最后在升压站汇集并送出。线路容量和故障隔离决定了风场的可靠性。',
  }),
];

const model = {
  id: 1, code: 'WH-2000-100', name: '2.0 MW 双馈异步机型', ratedPower: 2000, rotorDiameter: 100, hubHeight: 80,
  cutIn: 3, ratedWind: 10.5, cutOut: 25, rpmRated: 14, generatorType: '双馈异步',
  powerCurve: [[0, 0], [3, 0], [4, 120], [5, 280], [6, 520], [7, 850], [8, 1250], [9, 1680], [10, 1950], [10.5, 2000], [25, 2000]], status: 1,
};

const modelT09 = {
  id: 2, code: 'WH-3600-130', name: '3.6 MW 直驱永磁机型', ratedPower: 3600, rotorDiameter: 130, hubHeight: 100,
  cutIn: 3, ratedWind: 11.5, cutOut: 25, rpmRated: 11.8, generatorType: '直驱永磁',
  powerCurve: [[0, 0], [3, 0], [4, 180], [5, 430], [6, 780], [7, 1250], [8, 1800], [9, 2400], [10, 3000], [11, 3450], [11.5, 3600], [25, 3600]], status: 1,
};

const sites = [
  ['T01', 'A', -420, -320], ['T02', 'A', -420, 0], ['T03', 'A', -420, 320],
  ['T04', 'B', 0, -320], ['T05', 'B', 0, 0], ['T06', 'B', 0, 320],
  ['T07', 'C', 420, -320], ['T08', 'C', 420, 0], ['T09', 'C', 420, 320],
].map(([code, lineId, x, z], index) => ({
  id: index + 1, code, name: code, modelId: code === 'T09' ? 2 : 1, model: code === 'T09' ? modelT09 : model, lineId, x, z, enabled: true, faultCode: null, sortOrder: index + 1,
}));

export const farm = {
  models: [model, modelT09], sites,
  lines: [
    { id: 'A', name: '集电线路 A', capacity: 6600, turbineIds: ['T01', 'T02', 'T03'] },
    { id: 'B', name: '集电线路 B', capacity: 6600, turbineIds: ['T04', 'T05', 'T06'] },
    { id: 'C', name: '集电线路 C', capacity: 8000, turbineIds: ['T07', 'T08', 'T09'] },
  ],
  substation: { x: 720, z: 0, name: '110 kV 升压站' },
  boundary: { minX: -800, maxX: 800, minZ: -800, maxZ: 800, size: 4000 },
  totalCapacityKw: 19600,
};

export const parts = [
  ['blade', '叶片', 'BLADE', '叶轮系统', '由玻璃纤维和树脂复合材料制成的翼型结构。', '轮毂外侧，三支叶片组成扫掠面。', '轻质高强复合材料，内部为梁帽和腹板。', '翼型升力驱动叶轮旋转，把风的动能变成机械能。', '检查前缘侵蚀、裂纹和雷击痕迹。', [['长度', '58 m'], ['额定转速', '12 rpm']]],
  ['hub', '轮毂', 'HUB', '叶轮系统', '连接三支叶片与主轴的铸造核心。', '叶片根部与机舱之间。', '球墨铸铁壳体与变桨轴承。', '把叶片的气动载荷汇合到低速轴。', '定期检查螺栓预紧力和润滑。', [['重量', '42 t']]],
  ['main-shaft', '主轴', 'MAIN SHAFT', '传动链', '承受弯矩与扭矩的低速旋转轴。', '轮毂后方，穿过主轴承。', '合金钢锻件，表面经过热处理。', '将叶轮的低速大扭矩传给齿轮箱。', '监测轴承温度和振动。', [['转速', '12 rpm']]],
  ['gearbox', '齿轮箱', 'GEARBOX', '传动链', '把低速旋转提升到发电机所需转速。', '机舱中央。', '行星齿轮级与平行轴齿轮级。', '通过齿轮啮合完成转速与扭矩转换。', '检查油液颗粒度和齿面状态。', [['增速比', '1:97']]],
  ['generator', '发电机', 'GENERATOR', '电气系统', '利用电磁感应把机械功率变成电功率。', '齿轮箱后方。', '定子绕组、转子和冷却系统。', '转子磁场切割定子绕组，输出三相交流电。', '关注绕组温升、绝缘和轴承。', [['额定功率', '2 MW']]],
  ['converter', '变流器', 'CONVERTER', '电气系统', '调节频率、电压和无功功率的电力电子设备。', '机舱或塔底电气柜。', 'IGBT 功率模块与滤波器。', '把发电机输出变成符合电网要求的电能。', '保持柜内清洁并检查散热风道。', [['电压', '690 V']]],
  ['tower', '塔筒', 'TOWER', '支撑结构', '承受机舱重量和风载的锥形钢结构。', '地基与机舱之间。', '分段钢板卷制焊接，法兰连接。', '把机组抬到更稳定的高空风层。', '检查法兰螺栓、焊缝和防腐层。', [['轮毂高度', '80 m']]],
  ['yaw', '偏航系统', 'YAW SYSTEM', '控制系统', '让机舱始终对准主导风向。', '机舱底部与塔筒顶端。', '偏航电机、齿圈与制动器。', '根据风向标信号驱动机舱旋转。', '检查齿圈润滑和制动间隙。', [['偏航速度', '0.5°/s']]],
  ['pitch', '变桨系统', 'PITCH SYSTEM', '控制系统', '通过改变叶片角度调节气动功率。', '叶片根部。', '电动执行器与变桨轴承。', '低风速追求最大功率，高风速限制载荷。', '校验角度反馈和后备电源。', [['调节范围', '-5°~90°']]],
  ['foundation', '基础', 'FOUNDATION', '支撑结构', '把塔筒载荷传递给地基的钢筋混凝土结构。', '地下与塔筒底部。', '钢筋混凝土与锚栓笼。', '抵抗倾覆力矩、剪力和疲劳载荷。', '检查沉降、裂缝和排水。', [['埋深', '3.2 m']]],
].map(([code, name, enName, category, summary, position, structure, principle, maintenance, specs], index) => ({
  id: index + 1, code, name, enName, category, summary, position, structure, principle, maintenance,
  specs: specs.map(([label, value]) => ({ label, value })), sortOrder: index + 1, status: 1,
}));

export const summary = {
  name: '风枢 WindHub', slogan: '让每一阵风，被看见。', subtitle: '风力电场数字孪生与科普交互平台',
  turbineCount: 9, installedCapacityMw: 19.6, exhibitCount: exhibits.length, articleCount: articles.length,
  activeAlarms: 1, defaultWindSpeed: 8, defaultWindDir: 270, defaultQuality: 'medium', particlesEnabled: true, dayNight: 'day',
};

export { categories, categoryBySlug };
