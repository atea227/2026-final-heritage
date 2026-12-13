# 拾遗 · 非遗文化数字化展示平台

网页前端技术综合大作业:AIGC 驱动的跨平台交互应用。一个 Express 后端同时服务 PC 管理端(Vue 3 + Element Plus)与移动端(uni-app H5/小程序),素材(图片/音频/视频)由 AIGC 工具生成并带可见标识。

## 项目结构

```
final-heritage/
├── server/    Express + node:sqlite 后端(端口 3001,22 个接口,JWT + 限流)
├── admin/     Vue 3 + Element Plus 管理端(端口 5180)
├── mobile/    uni-app 移动端(端口 5181,H5)
├── docs/      课程交付文档(需求设计/接口文档/自测报告/测试报告/素材清单/AI 声明等)
├── shots/     运行截图
└── report/    大作业报告(Word)
```

## 快速启动(需要 Node.js >= 22)

```bash
# 1. 后端(首次启动自动建表并灌入种子数据:8 条非遗 + 演示留言)
cd server && npm install && npm run dev

# 2. PC 管理端(新开终端)
cd admin && npm install && npm run dev

# 3. 移动端 H5(新开终端)
cd mobile && npm install && npm run dev:h5
```

- 管理端:http://localhost:5180 (账号 admin / admin123)
- 移动端:http://localhost:5181
- 后端接口:http://localhost:3001/api

> 三端共用同一套后端接口;接口契约见 docs/01-接口约定.md,任何不一致以契约为准。

## 文档索引

| 文档 | 说明 |
|---|---|
| docs/03-需求与设计说明书.md | 背景、功能清单(含优先级)、原型、风险合规、分工进度 |
| docs/00-数据库设计.md / docs/mysql.sql | 表结构、ER、SQLite 与 MySQL 建表脚本 |
| docs/01-接口约定.md / docs/04-接口文档.md | 接口契约与真实请求响应示例 |
| docs/05-接口自测报告.md | 安全六项自测(注入/XSS/越权/脱敏/分页/限流)证据 |
| docs/06-测试报告.md | 功能用例与测试结果 |
| docs/prompts.md / docs/07-素材来源与授权清单.md | AIGC 提示词存档与素材授权声明 |
| docs/08-AI使用声明.md | 通义灵码使用记录表(课程考核要求) |
| docs/09-答辩讲解脚本.md | 2 分钟答辩稿与演示检查清单 |

## 技术要点

- 后端分层(routes / services / middleware / db),Node 24 内置 `node:sqlite`,零原生依赖;另有 MySQL 建表脚本可平滑切换
- 安全基线六项:参数化查询、敏感字段脱敏、错误不外泄、分页上限 50、管理接口 JWT 鉴权、express-rate-limit 限流
- AI 数字讲解员:预生成讲解音频优先,播放失败自动降级浏览器 Web Speech,配打字机字幕
- 全部 AIGC 素材页面可见「AI 生成」标识,提示词可追溯
- 接口自测脚本需要 bash 环境(Windows 用 Git Bash / WSL 运行 `npm run selftest`);两端共用规范见 `.lingma/rules.md`
