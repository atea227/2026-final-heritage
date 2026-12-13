// 认证业务:登录校验与 JWT 签发
'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { ApiError } = require('../utils');

// 登录:账号或密码错误统一提示,不区分"账号不存在"与"密码错误"(防用户枚举)
function login(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    throw new ApiError(1001, '参数错误:username 与 password 必填');
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  // 账号不存在与密码错误走同一提示;账号不存在时也跑一次哈希比较,时间恒定
  const hash = user ? user.password_hash : '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin';
  const matched = bcrypt.compareSync(password, hash);
  if (!user || !matched) {
    // 凭据错误按契约归 1001(参数错误);2003 预留给"已登录但无权限"场景
    throw new ApiError(1001, '账号或密码不正确');
  }

  // JWT 载荷只放非敏感标识(nickname 供 /api/auth/me 直接回显),有效期 12h(契约约定)
  const token = jwt.sign(
    { id: user.id, username: user.username, nickname: user.nickname, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    token,
    username: user.username,
    nickname: user.nickname,
    role: user.role,
  };
}

// 当前登录用户信息:绝不回传 password_hash
function me(user) {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    role: user.role,
  };
}

module.exports = { login, me };
