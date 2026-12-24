export const VIP_PLANS = [
  {
    code: 'monthly',
    name: '月度会员',
    level: 1,
    months: 1,
    amount: 29,
    originalAmount: 29,
    tag: '轻量体验',
    description: '适合短期准备答辩、集中体验全部高级功能。',
  },
  {
    code: 'quarterly',
    name: '季度会员',
    level: 2,
    months: 3,
    amount: 79,
    originalAmount: 87,
    tag: '最受欢迎',
    description: '覆盖整个毕业设计周期，平均每月约 26 元。',
    recommended: true,
  },
  {
    code: 'yearly',
    name: '年度会员',
    level: 3,
    months: 12,
    amount: 199,
    originalAmount: 348,
    tag: '长期使用',
    description: '一次开通，全年畅看知识库与全部交互实验。',
  },
];

export const VIP_BENEFITS = [
  '机组解剖：10 个部件完整讲解、聚焦与剖视',
  '仿真实验室：全部工况、故障注入与记录保存',
  '知识库：全部长文、原理图解与工程笔记',
  '后续新增的会员实验与专题内容',
];

export function planByCode(code) {
  return VIP_PLANS.find((plan) => plan.code === code) || null;
}

export function isVipActive(expireAt) {
  if (!expireAt) return false;
  const time = new Date(expireAt).getTime();
  return Number.isFinite(time) && time > Date.now();
}
