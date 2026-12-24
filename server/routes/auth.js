import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { one, query } from '../db.js';
import { adminDto } from '../dto.js';
import { asyncHandler, badRequest, ok, unauthorized } from '../utils.js';
import { authRequired, signToken } from '../middleware/auth.js';

const router = Router();

router.post('/login', asyncHandler(async (req, res) => {
  const schema = z.object({
    username: z.string().trim().min(1, '请输入账号').max(32),
    password: z.string().min(1, '请输入密码').max(100),
  });
  const { username, password } = schema.parse(req.body);
  const user = await one('SELECT * FROM admin_user WHERE username = ? AND status = 1', [username]);
  if (!user) throw unauthorized('账号或密码错误');
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw unauthorized('账号或密码错误');
  await query('UPDATE admin_user SET last_login_at = NOW() WHERE id = ?', [user.id]);
  const token = signToken(user);
  return ok(res, { token, user: adminDto({ ...user, last_login_at: new Date() }) });
}));

router.get('/me', authRequired, asyncHandler(async (req, res) => ok(res, req.user)));

router.post('/password', authRequired, asyncHandler(async (req, res) => {
  const schema = z.object({
    oldPassword: z.string().min(1),
    newPassword: z.string().min(8, '新密码至少 8 位').max(64),
  });
  const { oldPassword, newPassword } = schema.parse(req.body);
  const user = await one('SELECT * FROM admin_user WHERE id = ?', [req.user.id]);
  const match = await bcrypt.compare(oldPassword, user.password_hash);
  if (!match) throw badRequest('原密码不正确');
  const hash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE admin_user SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  return ok(res, { changed: true });
}));

export default router;
