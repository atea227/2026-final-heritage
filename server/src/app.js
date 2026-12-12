// 拾遗·非遗文化数字化展示平台 后端入口
// 启动流程:加载配置 → 建表 → 灌种子(仅空库)→ 挂载中间件与路由 → 监听 3001
'use strict';

const path = require('node:path');
const express = require('express');
const cors = require('cors');

const { PORT } = require('./config');
require('./db'); // 引入即建表(幂等,CREATE TABLE IF NOT EXISTS)
const { seedIfEmpty } = require('./seed');
seedIfEmpty(); // 仅 users 表为空时灌入种子数据

const publicRouter = require('./routes/public');
const adminRouter = require('./routes/admin');
const { apiLimiter } = require('./middleware/limiter');
const { notFoundHandler, errorHandler } = require('./middleware/errors');

const app = express();

// 跨域:管理端(5180)与移动端 H5(5181)开发时跨端口访问
app.use(cors());

// JSON 请求体解析:限制 256kb 防超大 payload
app.use(express.json({ limit: '256kb' }));

// 公开接口全局限流:100 次/分钟,触发返回 HTTP 200 + code 3001
app.use('/api', apiLimiter);

// 业务路由:/api 前缀
app.use('/api', publicRouter);
app.use('/api', adminRouter);

// 静态素材:接口中只存相对路径(如 /static/images/cover-paper-cut.webp)
app.use('/static', express.static(path.join(__dirname, '..', 'public', 'static')));

// 根路径:给浏览器一个直观的服务说明
app.get('/', (req, res) => {
  res.json({
    code: 0,
    message: 'ok',
    data: {
      name: '拾遗 · 非遗文化数字化展示平台 API',
      docs: 'docs/01-接口约定.md',
      health: 'GET /api/banners',
    },
  });
});

// 404 兜底 + 统一错误包装(放在所有路由之后)
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[server] 拾遗后端已启动:http://localhost:${PORT}`);
});
