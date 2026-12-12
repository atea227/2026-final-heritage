// 通用工具:统一响应结构、业务异常、HTML 转义、分页解析、参数校验
'use strict';

// 业务异常:code 为契约错误码,httpStatus 默认 200(契约:业务失败一律 HTTP 200)
class ApiError extends Error {
  constructor(code, message, httpStatus = 200) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

// 成功响应:{ code: 0, message: 'ok', data }
function ok(res, data) {
  res.json({ code: 0, message: 'ok', data: data === undefined ? null : data });
}

// HTML 实体转义:留言昵称/内容入库前调用,防存储型 XSS
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 分页解析:page 从 1 起,pageSize 默认 10、上限 50(超出截断,契约约定)
function parsePagination(page, pageSize, maxSize = 50) {
  let p = Number.parseInt(String(page ?? ''), 10);
  if (!Number.isInteger(p) || p < 1) p = 1;
  let s = Number.parseInt(String(pageSize ?? ''), 10);
  if (!Number.isInteger(s) || s < 1) s = 10;
  if (s > maxSize) s = maxSize;
  return { page: p, pageSize: s };
}

// 路径参数转正整数:非法直接抛参数错误(如 /api/heritage/abc)
function toPositiveInt(value, name = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new ApiError(1001, `参数错误:${name} 必须为正整数`);
  }
  return n;
}

// 可选字符串参数校验:缺失给默认值,必填/长度超限抛参数错误
function optStr(value, name, { required = false, max = 0, def = '' } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(1001, `参数错误:${name} 必填`);
    return def;
  }
  if (typeof value !== 'string') throw new ApiError(1001, `参数错误:${name} 必须为字符串`);
  if (required && !value.trim()) throw new ApiError(1001, `参数错误:${name} 不能为空`);
  if (max > 0 && value.length > max) {
    throw new ApiError(1001, `参数错误:${name} 长度不能超过 ${max} 字`);
  }
  return value;
}

// 可选整数参数校验:缺失给默认值,给了但不是整数则抛参数错误
function optInt(value, name, def = 0) {
  if (value === undefined || value === null || value === '') return def;
  const n = Number(value);
  if (!Number.isInteger(n)) throw new ApiError(1001, `参数错误:${name} 必须为整数`);
  return n;
}

// 枚举参数校验:值必须在白名单内
function optEnum(value, name, allowed, def) {
  if (value === undefined || value === null || value === '') return def;
  if (!allowed.includes(value)) {
    throw new ApiError(1001, `参数错误:${name} 必须为 ${allowed.join('/')}`);
  }
  return value;
}

module.exports = {
  ApiError,
  ok,
  escapeHtml,
  parsePagination,
  toPositiveInt,
  optStr,
  optInt,
  optEnum,
};
