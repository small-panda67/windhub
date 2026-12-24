import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { one } from '../db.js';
import { userDto } from '../dto.js';
import { forbidden, unauthorized } from '../utils.js';

export function signUserToken(user) {
  return jwt.sign(
    { sub: user.id, role: 'user', scope: 'user' },
    config.jwtSecret,
    { expiresIn: config.userJwtExpiresIn, algorithm: 'HS256' },
  );
}

async function readUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw unauthorized('登录已过期，请重新登录');
  }
  if (payload.scope !== 'user' || payload.role !== 'user') {
    throw unauthorized('请使用普通用户账号登录');
  }
  const row = await one('SELECT * FROM user_account WHERE id = ?', [payload.sub]);
  if (!row) throw unauthorized('账号不存在');
  if (!row.status) throw forbidden('账号已被禁用，请联系管理员');
  return userDto(row);
}

export async function userRequired(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) throw unauthorized('请先登录');
    req.user = await readUser(match[1]);
    next();
  } catch (err) {
    next(err);
  }
}

/** 有普通用户 token 就解析，无 token 或 token 无效则作为访客继续。 */
export async function userOptional(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (match) req.user = await readUser(match[1]);
  } catch {
    req.user = undefined;
  }
  next();
}
