import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { forbidden, unauthorized } from '../utils.js';
import { one } from '../db.js';
import { adminDto } from '../dto.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role, scope: 'admin' },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn, algorithm: 'HS256' },
  );
}

export async function authRequired(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) throw unauthorized();
    let payload;
    try {
      payload = jwt.verify(match[1], config.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw unauthorized('登录已过期，请重新登录');
    }
    if (payload.scope !== 'admin' || !['editor', 'super'].includes(payload.role)) {
      throw unauthorized('请使用管理员账号登录');
    }
    const user = await one('SELECT * FROM admin_user WHERE id = ? AND status = 1', [payload.sub]);
    if (!user) throw unauthorized('账号不存在或已禁用');
    req.user = adminDto(user);
    next();
  } catch (err) {
    next(err);
  }
}

export function roleRequired(role) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (role === 'super' && req.user.role !== 'super') return next(forbidden('该操作仅超级管理员可用'));
    return next();
  };
}
