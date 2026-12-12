// JWT 鉴权中间件:/api/admin/* 全部接口必须携带有效 token
// 失败统一返回 HTTP 401 + { code: 2001 }(契约约定,伪造/过期/缺失同样处理)
'use strict';

const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const { ApiError } = require('../utils');

const AUTH_ERROR = () => new ApiError(2001, '未登录或 token 失效', 401);

module.exports = function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  // 只接受 "Bearer <token>" 形式
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return next(AUTH_ERROR());
  try {
    // 校验签名与有效期,通过后把载荷挂到 req.user 供后续路由使用
    req.user = jwt.verify(match[1].trim(), JWT_SECRET);
    return next();
  } catch (err) {
    return next(AUTH_ERROR());
  }
};
