// 全局配置:优先读取 .env,缺失时有兜底默认值,保证没有 .env 也能启动
'use strict';

// dotenv 只在环境变量不存在时写入 process.env,重复调用安全
require('dotenv').config();

const PORT = Number.parseInt(process.env.PORT || '3001', 10) || 3001;

// JWT 签名密钥:.env 缺失时使用与 .env 相同的演示密钥兜底
const JWT_SECRET = process.env.JWT_SECRET || 'shiyi-heritage-secret-2026';

// JWT 有效期:12 小时(契约约定)
const JWT_EXPIRES_IN = '12h';

// 分页上限:pageSize 超出按 50 截断(契约约定)
const MAX_PAGE_SIZE = 50;

module.exports = { PORT, JWT_SECRET, JWT_EXPIRES_IN, MAX_PAGE_SIZE };
