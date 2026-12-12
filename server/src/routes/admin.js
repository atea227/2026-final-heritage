// 管理接口路由:/api/admin/* 全部需要 JWT(契约 01 §3,9~22)
'use strict';

const express = require('express');
const router = express.Router();

const heritageService = require('../services/heritageService');
const commentService = require('../services/commentService');
const bannerService = require('../services/bannerService');
const statsService = require('../services/statsService');
const { ok, parsePagination, toPositiveInt, optStr, optEnum, ApiError } = require('../utils');
const requireAuth = require('../middleware/auth');

// 该前缀下所有路由统一鉴权:无 token / token 无效一律 401 + 2001
router.use('/admin', requireAuth);

// ---------- 9. GET /api/admin/stats 仪表盘统计 ----------
router.get('/admin/stats', (req, res) => {
  ok(res, statsService.getStats());
});

// ---------- 10. GET /api/admin/heritage 非遗列表(含 draft) ----------
router.get('/admin/heritage', (req, res) => {
  const { page: p, pageSize } = parsePagination(req.query.page, req.query.pageSize);
  const keyword = optStr(req.query.keyword, 'keyword', { max: 100 });
  const status = optEnum(req.query.status, 'status', ['published', 'draft']);
  ok(res, heritageService.listAdmin({ page: p, pageSize, keyword, status }));
});

// ---------- 11. POST /api/admin/heritage 新增非遗 ----------
router.post('/admin/heritage', (req, res) => {
  const body = req.body || {};
  ok(res, heritageService.create(body));
});

// ---------- 12. PUT /api/admin/heritage/:id 更新非遗 ----------
router.put('/admin/heritage/:id', (req, res) => {
  const id = toPositiveInt(req.params.id);
  const body = req.body || {};
  ok(res, heritageService.update(id, body));
});

// ---------- 13. DELETE /api/admin/heritage/:id 删除非遗(级联) ----------
router.delete('/admin/heritage/:id', (req, res) => {
  const id = toPositiveInt(req.params.id);
  ok(res, heritageService.remove(id));
});

// ---------- 14. GET /api/admin/heritage/:id/media 项目图集 ----------
router.get('/admin/heritage/:id/media', (req, res) => {
  const id = toPositiveInt(req.params.id);
  ok(res, heritageService.listMedia(id));
});

// ---------- 15. POST /api/admin/heritage/:id/media 新增素材 ----------
router.post('/admin/heritage/:id/media', (req, res) => {
  const id = toPositiveInt(req.params.id);
  const body = req.body || {};
  ok(res, heritageService.addMedia(id, body));
});

// ---------- 16. DELETE /api/admin/media/:id 删除素材 ----------
router.delete('/admin/media/:id', (req, res) => {
  const id = toPositiveInt(req.params.id);
  ok(res, heritageService.removeMedia(id));
});

// ---------- 17. GET /api/admin/comments 留言列表(含状态筛选) ----------
router.get('/admin/comments', (req, res) => {
  const { page: p, pageSize } = parsePagination(req.query.page, req.query.pageSize);
  const status = optEnum(req.query.status, 'status', ['pending', 'approved', 'rejected']);
  ok(res, commentService.listAdmin({ page: p, pageSize, status }));
});

// ---------- 18. PUT /api/admin/comments/:id/status 审核留言 ----------
router.put('/admin/comments/:id/status', (req, res) => {
  const id = toPositiveInt(req.params.id);
  const body = req.body || {};
  ok(res, commentService.setStatus(id, body.status));
});

// ---------- 19. DELETE /api/admin/comments/:id 删除留言 ----------
router.delete('/admin/comments/:id', (req, res) => {
  const id = toPositiveInt(req.params.id);
  ok(res, commentService.remove(id));
});

// ---------- 20. GET /api/admin/banners 轮播列表(含未上架) ----------
router.get('/admin/banners', (req, res) => {
  ok(res, bannerService.listAdmin());
});

// ---------- 21. POST /api/admin/banners 新增轮播 ----------
router.post('/admin/banners', (req, res) => {
  const body = req.body || {};
  ok(res, bannerService.create(body));
});

// ---------- 22. DELETE /api/admin/banners/:id 删除轮播 ----------
router.delete('/admin/banners/:id', (req, res) => {
  const id = toPositiveInt(req.params.id);
  ok(res, bannerService.remove(id));
});

module.exports = router;
