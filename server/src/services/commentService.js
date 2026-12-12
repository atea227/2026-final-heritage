// 留言业务:游客提交(转义+待审)、公开列表(仅 approved)、管理端审核与删除
'use strict';

const db = require('../db');
const { ApiError, escapeHtml } = require('../utils');

// 游客提交留言:昵称 1-20 字、内容 1-200 字;入库前做 HTML 实体转义,状态固定 pending
function submit(heritageId, nickname, content) {
  const exist = db.prepare('SELECT id FROM heritage WHERE id = ?').get(heritageId);
  if (!exist) throw new ApiError(1002, '非遗项目不存在');

  if (typeof nickname !== 'string' || !nickname.trim()) {
    throw new ApiError(1001, '参数错误:昵称不能为空');
  }
  if (nickname.length > 20) {
    throw new ApiError(1001, '参数错误:昵称不能超过 20 字');
  }
  if (typeof content !== 'string' || !content.trim()) {
    throw new ApiError(1001, '参数错误:留言内容不能为空');
  }
  if (content.length > 200) {
    throw new ApiError(1001, '参数错误:留言内容不能超过 200 字');
  }

  // HTML 实体转义后再入库,防止存储型 XSS(读取端原样展示即是安全文本)
  const info = db
    .prepare('INSERT INTO comments (heritage_id, nickname, content, status) VALUES (?, ?, ?, ?)')
    .run(heritageId, escapeHtml(nickname.trim()), escapeHtml(content.trim()), 'pending');

  return { id: Number(info.lastInsertRowid), status: 'pending' };
}

// 公开留言列表:仅 approved,最新在前
function listPublic(heritageId, page, pageSize) {
  const exist = db.prepare('SELECT id FROM heritage WHERE id = ?').get(heritageId);
  if (!exist) throw new ApiError(1002, '非遗项目不存在');

  const total = db
    .prepare("SELECT COUNT(*) AS c FROM comments WHERE heritage_id = ? AND status = 'approved'")
    .get(heritageId).c;
  const offset = (page - 1) * pageSize;
  const list = db
    .prepare(
      `SELECT id, nickname, content, created_at
       FROM comments
       WHERE heritage_id = ? AND status = 'approved'
       ORDER BY id DESC
       LIMIT ? OFFSET ?`
    )
    .all(heritageId, pageSize, offset);

  return { list, total, page, pageSize };
}

// 管理端留言列表:含全部状态,join 出非遗标题
function listAdmin({ page, pageSize, status }) {
  const where = ['1 = 1'];
  const params = [];
  if (status) {
    where.push('c.status = ?');
    params.push(String(status));
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const total = db
    .prepare(`SELECT COUNT(*) AS c FROM comments c ${whereSql}`)
    .get(...params).c;
  const offset = (page - 1) * pageSize;
  const list = db
    .prepare(
      `SELECT c.id, c.heritage_id, c.nickname, c.content, c.status, c.created_at, h.title AS heritageTitle
       FROM comments c
       LEFT JOIN heritage h ON h.id = c.heritage_id
       ${whereSql}
       ORDER BY c.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, offset);

  return { list, total, page, pageSize };
}

// 审核留言:status 限 pending/approved/rejected
function setStatus(id, status) {
  const exist = db.prepare('SELECT id FROM comments WHERE id = ?').get(id);
  if (!exist) throw new ApiError(1002, '留言不存在');
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    throw new ApiError(1001, '参数错误:status 必须为 pending/approved/rejected');
  }
  db.prepare('UPDATE comments SET status = ? WHERE id = ?').run(status, id);
  return { id, status };
}

// 删除留言
function remove(id) {
  const exist = db.prepare('SELECT id FROM comments WHERE id = ?').get(id);
  if (!exist) throw new ApiError(1002, '留言不存在');
  db.prepare('DELETE FROM comments WHERE id = ?').run(id);
  return { id };
}

module.exports = { submit, listPublic, listAdmin, setStatus, remove };
