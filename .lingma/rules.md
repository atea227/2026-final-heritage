# 拾遗 · 两端共用开发规范(.lingma/rules)

> 本文件是 PC 管理端(admin/)与 uni-app 移动端(mobile/)共用的 AI 编码规范,
> 通义灵码在本仓库工作时应遵循以下约定;接口细节以 docs/01-接口约定.md 为准。

## 1. 接口口径(两端一致)

- 后端基址:管理端 `http://localhost:3001`(src/api/request.js),移动端同(src/utils/api.js 的 BASE_URL);局域网真机调试时改为电脑内网 IP
- 统一响应 `{code, message, data}`:`code=0` 成功;`1001` 参数错误(含账号或密码不正确);`1002` 资源不存在;`2001` 未登录/token 失效;`2003` 无权限;`3001` 请求过于频繁;`5000` 服务器内部错误
- 鉴权仅管理端需要:请求头 `Authorization: Bearer <token>`;响应 HTTP 401 时清除本地凭证并跳转登录页
- 分页参数 `page` / `pageSize`(上限 50),返回 `{list, total, page, pageSize}`
- 静态素材一律相对路径(如 `/static/images/xx.webp`),展示时用 `BASE_URL + url` 拼接

## 2. 命名与风格

- 组件 PascalCase、变量/函数 camelCase、常量 UPPER_SNAKE;注释一律中文
- 管理端视图放 src/views/,移动端页面放 pages/<名>/<名>.vue;页面文件名与 pages.json 路径严格一致
- 时间字段直接渲染后端返回的 `created_at` 字符串,前端不做时区换算

## 3. 错误处理口径

- 管理端:axios 响应拦截统一处理——`code!==0` 用 ElMessage.error 提示 message 并 reject;HTTP 401 清 token 跳 /login
- 移动端:uni.request 封装统一解包,失败/非 0 一律 uni.showToast 提示,页面保持可用不白屏;图片加载失败显示纯色占位
- 两者都不向用户暴露堆栈、SQL、内部路径

## 4. 安全与合规

- 不在代码中硬编码密钥;JWT 密钥只在后端 .env(有兜底默认值)
- 用户输入展示必须走框架默认文本渲染(Vue 模板/uni-app text),禁止 v-html/富文本注入
- 每处 AIGC 素材(图片/音频/视频)在页面上必须有可见的「AI 生成」标识;新增素材展示时同步补角标
- 游客留言先审后显:提交成功提示"审核通过后展示",前端不提供任何绕过审核的展示路径

## 5. 提交规范

- 提交信息格式 `feat|fix|docs|chore: 中文描述`;分支 main / develop / feature-xxx
- 两个子工程改动分开提交,不混在一个 commit 里
