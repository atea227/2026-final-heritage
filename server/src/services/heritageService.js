// 非遗项目业务:公开列表/详情/时间轴、管理端增删改查与图集素材
// 所有 SQL 全部参数化查询,严禁字符串拼接
'use strict';

const db = require('../db');
const { ApiError } = require('../utils');

// 时间轴固定展示顺序(契约约定):先秦 → 汉唐 → 宋元 → 明清 → 传承至今
const TIMELINE_ERAS = ['先秦', '汉唐', '宋元', '明清', '传承至今'];

// 公开列表:仅 published,按 sort 升序、id 降序
function listPublic({ page, pageSize, category, era, keyword }) {
  const where = ['status = ?'];
  const params = ['published'];

  if (category) {
    where.push('category = ?');
    params.push(String(category));
  }
  if (era) {
    where.push('era = ?');
    params.push(String(era));
  }
  if (keyword) {
    where.push('(title LIKE ? OR summary LIKE ?)');
    const like = `%${String(keyword)}%`;
    params.push(like, like);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const total = db.prepare(`SELECT COUNT(*) AS c FROM heritage ${whereSql}`).get(...params).c;
  const offset = (page - 1) * pageSize;
  const list = db
    .prepare(
      `SELECT id, title, category, province, era, level, summary, cover, views
       FROM heritage ${whereSql}
       ORDER BY sort ASC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, offset);

  return { list, total, page, pageSize };
}

// 详情:全字段 + 图集;不存在抛 1002;每次访问 views + 1
function getDetail(id) {
  const row = db.prepare('SELECT * FROM heritage WHERE id = ?').get(id);
  if (!row) throw new ApiError(1002, '非遗项目不存在');

  db.prepare('UPDATE heritage SET views = views + 1 WHERE id = ?').run(id);
  const media = db
    .prepare(
      'SELECT id, type, title, url, sort FROM heritage_media WHERE heritage_id = ? ORDER BY sort ASC, id ASC'
    )
    .all(id);

  return { ...row, views: row.views + 1, media };
}

// 年代时间轴:固定 era 顺序输出,count 为该 era 的 published 项目数
function timeline() {
  const placeholders = TIMELINE_ERAS.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT id, title, cover, category, era
       FROM heritage
       WHERE status = 'published' AND era IN (${placeholders})
       ORDER BY sort ASC, id ASC`
    )
    .all(...TIMELINE_ERAS);

  return TIMELINE_ERAS.map((era) => {
    const items = rows.filter((r) => r.era === era).map((r) => ({
      id: r.id,
      title: r.title,
      cover: r.cover,
      category: r.category,
    }));
    return { era, count: items.length, items };
  });
}

// 管理端列表:含 draft,keyword 匹配 title/summary,status 可筛选
function listAdmin({ page, pageSize, keyword, status }) {
  const where = ['1 = 1'];
  const params = [];
  if (keyword) {
    where.push('(title LIKE ? OR summary LIKE ?)');
    const like = `%${String(keyword)}%`;
    params.push(like, like);
  }
  if (status) {
    where.push('status = ?');
    params.push(String(status));
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const total = db.prepare(`SELECT COUNT(*) AS c FROM heritage ${whereSql}`).get(...params).c;
  const offset = (page - 1) * pageSize;
  const list = db
    .prepare(
      `SELECT id, title, category, province, era, level, summary, cover, views, status, updated_at
       FROM heritage ${whereSql}
       ORDER BY sort ASC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, offset);

  return { list, total, page, pageSize };
}

// 新增非遗:title/category 必填;返回创建后的完整记录
function create(body) {
  if (typeof body.title !== 'string' || !body.title.trim()) {
    throw new ApiError(1001, '参数错误:title 必填');
  }
  if (typeof body.category !== 'string' || !body.category.trim()) {
    throw new ApiError(1001, '参数错误:category 必填');
  }
  const status = body.status === undefined || body.status === '' ? 'published' : body.status;
  if (!['published', 'draft'].includes(status)) {
    throw new ApiError(1001, '参数错误:status 必须为 published/draft');
  }
  const sort = Number.isInteger(body.sort) ? body.sort : 0;
  const toStr = (v) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v));
  const info = db
    .prepare(
      `INSERT INTO heritage (title, category, province, era, level, summary, content, cover, views, status, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    )
    .run(
      body.title.trim(),
      body.category.trim(),
      toStr(body.province),
      toStr(body.era),
      toStr(body.level) || '国家级',
      toStr(body.summary),
      toStr(body.content),
      toStr(body.cover),
      status,
      sort
    );
  const created = db.prepare('SELECT * FROM heritage WHERE id = ?').get(Number(info.lastInsertRowid));
  return created;
}

// 更新非遗:白名单字段部分更新,同时刷新 updated_at
function update(id, body) {
  const exist = db.prepare('SELECT id FROM heritage WHERE id = ?').get(id);
  if (!exist) throw new ApiError(1002, '非遗项目不存在');

  // 允许更新的字段白名单(严格收敛,防止误改 id/views/created_at)
  const allowed = ['title', 'category', 'province', 'era', 'level', 'summary', 'content', 'cover', 'status', 'sort'];
  const sets = [];
  const params = [];
  for (const key of allowed) {
    if (body[key] === undefined) continue;
    if (key === 'title' && (typeof body.title !== 'string' || !body.title.trim())) {
      throw new ApiError(1001, '参数错误:title 不能为空');
    }
    if (key === 'category' && (typeof body.category !== 'string' || !body.category.trim())) {
      throw new ApiError(1001, '参数错误:category 不能为空');
    }
    if (key === 'status' && !['published', 'draft'].includes(body.status)) {
      throw new ApiError(1001, '参数错误:status 必须为 published/draft');
    }
    if (key === 'sort' && !Number.isInteger(body.sort)) {
      throw new ApiError(1001, '参数错误:sort 必须为整数');
    }
    sets.push(`${key} = ?`);
    params.push(body[key]);
  }
  if (sets.length === 0) {
    throw new ApiError(1001, '参数错误:至少提供一个可更新字段');
  }

  sets.push(`updated_at = datetime('now', 'localtime')`);
  db.prepare(`UPDATE heritage SET ${sets.join(', ')} WHERE id = ?`).run(...params, id);
  return db.prepare('SELECT * FROM heritage WHERE id = ?').get(id);
}

// 删除非遗:外键 CASCADE 自动级联清理图集与留言
function remove(id) {
  const exist = db.prepare('SELECT id FROM heritage WHERE id = ?').get(id);
  if (!exist) throw new ApiError(1002, '非遗项目不存在');
  db.prepare('DELETE FROM heritage WHERE id = ?').run(id);
  return { id };
}

// 图集:某项目全部素材,按 sort 升序
function listMedia(heritageId) {
  const exist = db.prepare('SELECT id FROM heritage WHERE id = ?').get(heritageId);
  if (!exist) throw new ApiError(1002, '非遗项目不存在');
  return db
    .prepare(
      'SELECT id, heritage_id, type, title, url, sort, created_at FROM heritage_media WHERE heritage_id = ? ORDER BY sort ASC, id ASC'
    )
    .all(heritageId);
}

// 新增图集素材:url 必填,type 限 image/audio/video
function addMedia(heritageId, body) {
  const exist = db.prepare('SELECT id FROM heritage WHERE id = ?').get(heritageId);
  if (!exist) throw new ApiError(1002, '非遗项目不存在');

  if (!['image', 'audio', 'video'].includes(body.type)) {
    throw new ApiError(1001, '参数错误:type 必须为 image/audio/video');
  }
  if (typeof body.url !== 'string' || !body.url.trim()) {
    throw new ApiError(1001, '参数错误:url 必填');
  }
  if (body.url.length > 500) {
    throw new ApiError(1001, '参数错误:url 长度不能超过 500 字符');
  }

  const sort = Number.isInteger(body.sort) ? body.sort : 0;
  const info = db
    .prepare('INSERT INTO heritage_media (heritage_id, type, title, url, sort) VALUES (?, ?, ?, ?, ?)')
    .run(heritageId, body.type, body.title || '', body.url.trim(), sort);
  const created = db
    .prepare('SELECT id, heritage_id, type, title, url, sort, created_at FROM heritage_media WHERE id = ?')
    .get(Number(info.lastInsertRowid));
  return created;
}

// 删除单条素材
function removeMedia(mediaId) {
  const exist = db.prepare('SELECT id FROM heritage_media WHERE id = ?').get(mediaId);
  if (!exist) throw new ApiError(1002, '素材不存在');
  db.prepare('DELETE FROM heritage_media WHERE id = ?').run(mediaId);
  return { id: mediaId };
}

module.exports = {
  TIMELINE_ERAS,
  listPublic,
  getDetail,
  timeline,
  listAdmin,
  create,
  update,
  remove,
  listMedia,
  addMedia,
  removeMedia,
};
