// 公开接口路由:非遗列表/详情/留言/轮播/时间轴 + 认证接口
// 对应契约 01 §1(1~6)与 §2(7~8)
'use strict';

const express = require('express');
const router = express.Router();

const heritageService = require('../services/heritageService');
const commentService = require('../services/commentService');
const bannerService = require('../services/bannerService');
const authService = require('../services/authService');
const { ok, parsePagination, toPositiveInt, optStr, optEnum, ApiError } = require('../utils');
const requireAuth = require('../middleware/auth');
const { loginLimiter } = require('../middleware/limiter');

// ---------- 1. GET /api/heritage 非遗列表(公开) ----------
router.get('/heritage', (req, res) => {
  const { page: p, pageSize: pageSize } = parsePagination(req.query.page, req.query.pageSize);
  const category = optStr(req.query.category, 'category');
  const era = optStr(req.query.era, 'era');
  const keyword = optStr(req.query.keyword, 'keyword', { max: 100 });
  ok(
    res,
    heritageService.listPublic({ page: p, pageSize, category, era, keyword })
  );
});

// ---------- 2. GET /api/heritage/:id 非遗详情(公开,views+1) ----------
router.get('/heritage/:id', (req, res) => {
  const id = toPositiveInt(req.params.id);
  ok(res, heritageService.getDetail(id));
});

// ---------- 3. GET /api/heritage/:id/comments 留言列表(仅 approved) ----------
router.get('/heritage/:id/comments', (req, res) => {
  const id = toPositiveInt(req.params.id);
  const { page: p, pageSize } = parsePagination(req.query.page, req.query.pageSize);
  ok(res, commentService.listPublic(id, p, pageSize));
});

// ---------- 4. POST /api/heritage/:id/comments 提交留言(转义+待审) ----------
router.post('/heritage/:id/comments', (req, res) => {
  const id = toPositiveInt(req.params.id);
  const body = req.body || {};
  const result = commentService.submit(id, body.nickname, body.content);
  ok(res, result);
});

// ---------- 5. GET /api/banners 首页轮播 ----------
router.get('/banners', (req, res) => {
  ok(res, bannerService.listPublic());
});

// ---------- 6. GET /api/timeline 年代时间轴 ----------
router.get('/timeline', (req, res) => {
  ok(res, heritageService.timeline());
});

// ---------- 7. POST /api/auth/login 登录(5 次/分钟限流) ----------
router.post('/auth/login', loginLimiter, (req, res) => {
  const body = req.body || {};
  ok(res, authService.login(body.username, body.password));
});

// ---------- 8. GET /api/auth/me 当前用户(需 JWT) ----------
router.get('/auth/me', requireAuth, (req, res) => {
  ok(res, authService.me(req.user));
});

module.exports = router;
