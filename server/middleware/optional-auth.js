import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { one } from '../db.js';
import { adminDto } from '../dto.js';

/** 有 token 则解析，无 token / 无效 token 不报错，作为访客继续。 */
export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return next();
    const payload = jwt.verify(match[1], config.jwtSecret, { algorithms: ['HS256'] });
    const user = await one('SELECT * FROM admin_user WHERE id = ? AND status = 1', [payload.sub]);
    if (user) req.user = adminDto(user);
    return next();
  } catch {
    return next();
  }
}
