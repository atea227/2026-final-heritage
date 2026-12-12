// 轮播业务:公开列表(published)、管理端全量列表/新增/删除
'use strict';

const db = require('../db');
const { ApiError } = require('../utils');

// 首页轮播:仅 published,按 sort 升序
function listPublic() {
  return db
    .prepare(
      "SELECT id, title, image, link FROM banners WHERE status = 'published' ORDER BY sort ASC, id ASC"
    )
    .all();
}

// 管理端轮播列表:全部(含未上架)
function listAdmin() {
  return db.prepare('SELECT * FROM banners ORDER BY sort ASC, id ASC').all();
}

// 新增轮播:image 必填;status 限 published/draft(下架即 draft)
function create(body) {
  if (typeof body.image !== 'string' || !body.image.trim()) {
    throw new ApiError(1001, '参数错误:image 必填');
  }
  if (body.image.length > 500) {
    throw new ApiError(1001, '参数错误:image 长度不能超过 500 字符');
  }
  const status = body.status === undefined || body.status === '' ? 'published' : body.status;
  if (!['published', 'draft'].includes(status)) {
    throw new ApiError(1001, '参数错误:status 必须为 published/draft');
  }
  const sort = Number.isInteger(body.sort) ? body.sort : 0;

  const info = db
    .prepare('INSERT INTO banners (title, image, link, sort, status) VALUES (?, ?, ?, ?, ?)')
    .run(body.title || '', body.image.trim(), body.link || '', sort, status);
  const created = db.prepare('SELECT * FROM banners WHERE id = ?').get(Number(info.lastInsertRowid));
  return created;
}

// 删除轮播
function remove(id) {
  const exist = db.prepare('SELECT id FROM banners WHERE id = ?').get(id);
  if (!exist) throw new ApiError(1002, '轮播不存在');
  db.prepare('DELETE FROM banners WHERE id = ?').run(id);
  return { id };
}

module.exports = { listPublic, listAdmin, create, remove };
