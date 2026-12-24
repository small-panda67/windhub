import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { config } from '../config.js';
import { one, query } from '../db.js';
import { userDto } from '../dto.js';
import { userRequired } from '../middleware/user-auth.js';
import { signUserToken } from '../middleware/user-auth.js';
import { VIP_BENEFITS, VIP_PLANS, isVipActive, planByCode } from '../vip.js';
import {
  AppError, asyncHandler, badRequest, clientIp, conflict, created, forbidden, notFound, ok, unauthorized,
} from '../utils.js';

const router = Router();
const PHONE_RE = /^1[3-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const targetSchema = z.object({
  target: z.string().trim().min(3, '请输入手机号或邮箱').max(120),
  channel: z.enum(['phone', 'email']),
});

function normalizeTarget(channel, target) {
  const value = channel === 'email' ? target.toLowerCase() : target.replace(/\s/g, '');
  if (channel === 'phone' && !PHONE_RE.test(value)) throw badRequest('请输入正确的 11 位手机号');
  if (channel === 'email' && (!EMAIL_RE.test(value) || value.length > 120)) throw badRequest('请输入正确的邮箱地址');
  return value;
}

function columnFor(channel) {
  return channel === 'phone' ? 'phone' : 'email';
}

async function findAccount(target) {
  return one('SELECT * FROM user_account WHERE phone = ? OR email = ? LIMIT 1', [target, target]);
}

async function consumeCode(target, purpose, code) {
  const row = await one(
    `SELECT * FROM user_verification_code
     WHERE target = ? AND purpose = ? AND used_at IS NULL AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1`,
    [target, purpose],
  );
  if (!row) throw badRequest('验证码已过期，请重新获取');
  if (row.attempts >= 5) throw badRequest('验证码尝试次数过多，请重新获取');
  const matched = await bcrypt.compare(String(code), row.code_hash);
  if (!matched) {
    await query('UPDATE user_verification_code SET attempts = attempts + 1 WHERE id = ?', [row.id]);
    throw badRequest('验证码不正确');
  }
  await query('UPDATE user_verification_code SET used_at = NOW() WHERE id = ?', [row.id]);
}

function authPayload(row) {
  return { token: signUserToken(row), user: userDto(row) };
}

async function touchLogin(id, method) {
  await query('UPDATE user_account SET last_login_at = NOW(), last_login_method = ? WHERE id = ?', [method, id]);
}

// ---------------- 验证码 ----------------
router.post('/send-code', asyncHandler(async (req, res) => {
  const body = targetSchema.extend({
    purpose: z.enum(['register', 'login', 'reset']).optional().default('login'),
  }).parse(req.body);
  const target = normalizeTarget(body.channel, body.target);

  const existing = await findAccount(target);
  if (body.purpose === 'register' && existing) {
    throw conflict('该账号已注册，请直接登录');
  }
  if (body.purpose === 'login' && existing && !existing.status) {
    throw forbidden('账号已被禁用，请联系管理员');
  }

  const recent = await one(
    `SELECT id FROM user_verification_code
     WHERE target = ? AND purpose = ? AND created_at > DATE_SUB(NOW(), INTERVAL 60 SECOND)
     LIMIT 1`,
    [target, body.purpose],
  );
  if (recent) throw new AppError(429, 'CODE_TOO_FREQUENT', '验证码发送过于频繁，请 60 秒后再试');

  const code = String(randomInt(100000, 999999));
  const codeHash = await bcrypt.hash(code, 8);
  await query(
    `INSERT INTO user_verification_code (target, channel, purpose, code_hash, expires_at, ip)
     VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE), ?)`,
    [target, body.channel, body.purpose, codeHash, clientIp(req)],
  );

  return ok(res, {
    target,
    channel: body.channel,
    purpose: body.purpose,
    expiresIn: 300,
    demo: config.demoShowCode,
    devCode: config.demoShowCode ? code : undefined,
  });
}));

// ---------------- 注册 ----------------
router.post('/register', asyncHandler(async (req, res) => {
  const body = targetSchema.extend({
    code: z.string().trim().regex(/^\d{6}$/, '请输入 6 位验证码'),
    password: z.string().min(8, '密码至少 8 位').max(64),
    nickname: z.string().trim().max(20).optional().default(''),
  }).parse(req.body);
  const target = normalizeTarget(body.channel, body.target);
  const column = columnFor(body.channel);

  const existing = await one(`SELECT id FROM user_account WHERE ${column} = ? LIMIT 1`, [target]);
  if (existing) throw conflict('该账号已注册，请直接登录');

  await consumeCode(target, 'register', body.code);
  const hash = await bcrypt.hash(body.password, 10);
  const nickname = body.nickname || `风友${target.slice(-4)}`;
  const result = await query(
    `INSERT INTO user_account (${column}, password_hash, nickname, last_login_method)
     VALUES (?, ?, ?, 'password')`,
    [target, hash, nickname],
  );
  const row = await one('SELECT * FROM user_account WHERE id = ?', [result.insertId]);
  await touchLogin(row.id, body.channel === 'phone' ? 'phone' : 'email');
  const fresh = await one('SELECT * FROM user_account WHERE id = ?', [row.id]);
  return created(res, authPayload(fresh));
}));

// ---------------- 验证码登录（未注册则自动创建） ----------------
router.post('/login/code', asyncHandler(async (req, res) => {
  const body = targetSchema.extend({
    code: z.string().trim().regex(/^\d{6}$/, '请输入 6 位验证码'),
  }).parse(req.body);
  const target = normalizeTarget(body.channel, body.target);
  const column = columnFor(body.channel);

  await consumeCode(target, 'login', body.code);

  let row = await findAccount(target);
  if (!row) {
    const nickname = `风友${target.slice(-4)}`;
    const result = await query(
      `INSERT INTO user_account (${column}, nickname, last_login_method) VALUES (?, ?, ?)`,
      [target, nickname, body.channel],
    );
    row = await one('SELECT * FROM user_account WHERE id = ?', [result.insertId]);
  }
  if (!row.status) throw forbidden('账号已被禁用，请联系管理员');
  await touchLogin(row.id, body.channel);
  const fresh = await one('SELECT * FROM user_account WHERE id = ?', [row.id]);
  return ok(res, authPayload(fresh));
}));

// ---------------- 账号密码登录 ----------------
router.post('/login/password', asyncHandler(async (req, res) => {
  const body = z.object({
    account: z.string().trim().min(1, '请输入手机号或邮箱').max(120),
    password: z.string().min(1, '请输入密码').max(64),
  }).parse(req.body);
  const account = body.account.toLowerCase();
  const row = await findAccount(account);
  if (!row || !row.password_hash) throw unauthorized('账号或密码错误');
  if (!row.status) throw forbidden('账号已被禁用，请联系管理员');
  const matched = await bcrypt.compare(body.password, row.password_hash);
  if (!matched) throw unauthorized('账号或密码错误');
  await touchLogin(row.id, 'password');
  const fresh = await one('SELECT * FROM user_account WHERE id = ?', [row.id]);
  return ok(res, authPayload(fresh));
}));

// ---------------- 当前用户 / 资料 ----------------
router.get('/me', userRequired, asyncHandler(async (req, res) => {
  const row = await one('SELECT * FROM user_account WHERE id = ?', [req.user.id]);
  return ok(res, userDto(row));
}));

router.patch('/profile', userRequired, asyncHandler(async (req, res) => {
  const body = z.object({
    nickname: z.string().trim().min(2, '昵称至少 2 个字符').max(20).optional(),
    avatarKey: z.string().trim().max(40).optional(),
  }).parse(req.body);
  if (body.nickname !== undefined) {
    await query('UPDATE user_account SET nickname = ? WHERE id = ?', [body.nickname, req.user.id]);
  }
  if (body.avatarKey !== undefined) {
    await query('UPDATE user_account SET avatar_key = ? WHERE id = ?', [body.avatarKey, req.user.id]);
  }
  const row = await one('SELECT * FROM user_account WHERE id = ?', [req.user.id]);
  return ok(res, userDto(row));
}));

router.post('/password', userRequired, asyncHandler(async (req, res) => {
  const body = z.object({
    oldPassword: z.string().max(64).optional().default(''),
    newPassword: z.string().min(8, '新密码至少 8 位').max(64),
  }).parse(req.body);
  const row = await one('SELECT * FROM user_account WHERE id = ?', [req.user.id]);
  if (row.password_hash) {
    const matched = await bcrypt.compare(body.oldPassword || '', row.password_hash);
    if (!matched) throw badRequest('原密码不正确');
  }
  const hash = await bcrypt.hash(body.newPassword, 10);
  await query('UPDATE user_account SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  return ok(res, { changed: true });
}));

// ---------------- VIP ----------------
router.get('/vip/plans', userRequired, asyncHandler(async (req, res) => {
  return ok(res, {
    plans: VIP_PLANS,
    benefits: VIP_BENEFITS,
    isVip: Boolean(req.user.isVip),
    vipLevel: req.user.vipLevel,
    vipExpireAt: req.user.vipExpireAt,
  });
}));

router.get('/vip/orders', userRequired, asyncHandler(async (req, res) => {
  const rows = await query(
    'SELECT * FROM user_vip_order WHERE user_id = ? ORDER BY id DESC LIMIT 20',
    [req.user.id],
  );
  return ok(res, rows.map((row) => ({
    orderNo: row.order_no,
    planCode: row.plan_code,
    planName: row.plan_name,
    amount: Number(row.amount),
    months: row.months,
    status: row.status,
    paidAt: row.paid_at,
    createdAt: row.created_at,
  })));
}));

router.post('/vip/orders', userRequired, asyncHandler(async (req, res) => {
  const body = z.object({ planCode: z.string().trim().min(1) }).parse(req.body);
  const plan = planByCode(body.planCode);
  if (!plan) throw notFound('会员套餐不存在');
  const orderNo = `WH${Date.now()}${randomInt(1000, 9999)}`;
  await query(
    `INSERT INTO user_vip_order (order_no, user_id, plan_code, plan_name, amount, months)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [orderNo, req.user.id, plan.code, plan.name, plan.amount, plan.months],
  );
  return created(res, {
    orderNo, planCode: plan.code, planName: plan.name, amount: plan.amount,
    months: plan.months, status: 'pending',
    paymentHint: '支付通道为预留状态，演示环境可直接确认支付以开通会员。',
  });
}));

router.post('/vip/orders/:orderNo/pay', userRequired, asyncHandler(async (req, res) => {
  const order = await one(
    'SELECT * FROM user_vip_order WHERE order_no = ? AND user_id = ?',
    [req.params.orderNo, req.user.id],
  );
  if (!order) throw notFound('订单不存在');
  if (order.status === 'paid') throw conflict('订单已支付');
  if (order.status !== 'pending') throw badRequest('订单已关闭');
  const plan = planByCode(order.plan_code);
  if (!plan) throw notFound('套餐不存在');

  await query(
    `UPDATE user_account
     SET vip_expire_at = DATE_ADD(GREATEST(COALESCE(vip_expire_at, NOW()), NOW()), INTERVAL ? MONTH),
         vip_level = GREATEST(vip_level, ?)
     WHERE id = ?`,
    [plan.months, plan.level, req.user.id],
  );
  await query(
    "UPDATE user_vip_order SET status = 'paid', paid_at = NOW() WHERE id = ?",
    [order.id],
  );
  const fresh = await one('SELECT * FROM user_account WHERE id = ?', [req.user.id]);
  return ok(res, {
    paid: true,
    orderNo: order.order_no,
    user: userDto(fresh),
    vipExpireAt: fresh.vip_expire_at,
    demoPayment: true,
  });
}));

export default router;
