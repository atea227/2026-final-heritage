// 统一错误处理:业务失败返回 HTTP 200 + 契约错误码;鉴权失败 401 + 2001;
// 未知异常对外只返回 5000 与通用文案,绝不外泄堆栈细节
'use strict';

const { ApiError } = require('../utils');

// 404 兜底:未被任何路由匹配的请求(含不存在的静态文件)统一返回 JSON
function notFoundHandler(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return next(new ApiError(1002, '接口不存在'));
  }
  return next(new ApiError(1002, '资源不存在'));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // express.json() 解析失败的请求体(非法 JSON):按参数错误处理
  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    return res.status(200).json({
      code: 1001,
      message: '参数错误:请求体必须是合法的 JSON',
      data: null,
    });
  }

  // 业务异常:按 ApiError 携带的错误码与 HTTP 状态返回
  if (err instanceof ApiError) {
    return res.status(err.httpStatus || 200).json({
      code: err.code,
      message: err.message,
      data: null,
    });
  }

  // 未知异常:服务端日志保留完整堆栈用于排查,对外只给通用文案
  console.error(`[5000] 服务器内部错误 ${req.method} ${req.originalUrl}:`, err);
  return res.status(200).json({
    code: 5000,
    message: '服务器内部错误,请稍后再试',
    data: null,
  });
}

module.exports = { notFoundHandler, errorHandler };
