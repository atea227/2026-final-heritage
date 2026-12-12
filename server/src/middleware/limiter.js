// 接口限流中间件:基于 express-rate-limit
// 契约约定:登录 5 次/分钟、公开接口 100 次/分钟;触发时返回 HTTP 200 + code 3001
'use strict';

const rateLimit = require('express-rate-limit');

// 触发限流后的统一响应:与全局响应结构一致,HTTP 状态保持 200
function limitedHandler(req, res) {
  res.status(200).json({
    code: 3001,
    message: '请求过于频繁,请稍后再试',
    data: null,
  });
}

const commonOptions = {
  windowMs: 60 * 1000, // 统计窗口 1 分钟
  standardHeaders: false, // 不输出 RateLimit-* 响应头
  legacyHeaders: false,
  handler: limitedHandler,
};

// 登录接口限流:5 次/分钟
const loginLimiter = rateLimit({ ...commonOptions, limit: 5 });

// 公开接口限流:100 次/分钟(挂载在 /api 全局)
const apiLimiter = rateLimit({ ...commonOptions, limit: 100 });

module.exports = { loginLimiter, apiLimiter };
