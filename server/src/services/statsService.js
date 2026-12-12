// 仪表盘统计业务:总量、待审数、总浏览、分类分布、最新留言
'use strict';

const db = require('../db');

// 管理端仪表盘数据
function getStats() {
  const heritageTotal = db.prepare('SELECT COUNT(*) AS c FROM heritage').get().c;
  const draftCount = db
    .prepare("SELECT COUNT(*) AS c FROM heritage WHERE status = 'draft'")
    .get().c;
  const commentPending = db
    .prepare("SELECT COUNT(*) AS c FROM comments WHERE status = 'pending'")
    .get().c;
  const totalViews = db.prepare('SELECT COALESCE(SUM(views), 0) AS v FROM heritage').get().v;
  const categoryDist = db
    .prepare('SELECT category, COUNT(*) AS count FROM heritage GROUP BY category ORDER BY count DESC')
    .all();
  const recentComments = db
    .prepare(
      `SELECT c.id, c.nickname, c.content, h.title AS heritageTitle, c.created_at, c.status
       FROM comments c
       LEFT JOIN heritage h ON h.id = c.heritage_id
       ORDER BY c.id DESC
       LIMIT 5`
    )
    .all();

  return {
    heritageTotal,
    draftCount,
    commentPending,
    totalViews,
    categoryDist,
    recentComments,
  };
}

module.exports = { getStats };
