// 数据库模块:Node 24 内置 node:sqlite(DatabaseSync),零原生依赖
// 职责:建立连接、打开外键、按 docs/00-数据库设计.md 的 DDL 建表
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

// 数据库文件落位 server/data/heritage.db,目录不存在则自动创建
const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'heritage.db'));

// SQLite 默认不启用外键约束,必须显式打开,heritage 删除时 CASCADE 才会级联清理
db.exec('PRAGMA foreign_keys = ON;');

// 建表 DDL:与 docs/00-数据库设计.md 完全一致(禁止改动字段名与约束)
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  nickname      TEXT NOT NULL DEFAULT '',
  role          TEXT NOT NULL DEFAULT 'admin',
  created_at    TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS heritage (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  category   TEXT NOT NULL,
  province   TEXT NOT NULL DEFAULT '',
  era        TEXT NOT NULL DEFAULT '',
  level      TEXT NOT NULL DEFAULT '国家级',
  summary    TEXT NOT NULL DEFAULT '',
  content    TEXT NOT NULL DEFAULT '',
  cover      TEXT NOT NULL DEFAULT '',
  views      INTEGER NOT NULL DEFAULT 0,
  status     TEXT NOT NULL DEFAULT 'published',
  sort       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_heritage_category ON heritage(category);
CREATE INDEX IF NOT EXISTS idx_heritage_status   ON heritage(status);

CREATE TABLE IF NOT EXISTS heritage_media (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  heritage_id INTEGER NOT NULL REFERENCES heritage(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,
  title       TEXT NOT NULL DEFAULT '',
  url         TEXT NOT NULL,
  sort        INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_media_heritage ON heritage_media(heritage_id);

CREATE TABLE IF NOT EXISTS comments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  heritage_id INTEGER NOT NULL REFERENCES heritage(id) ON DELETE CASCADE,
  nickname    TEXT NOT NULL,
  content     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending',
  created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_comments_heritage ON comments(heritage_id);
CREATE INDEX IF NOT EXISTS idx_comments_status   ON comments(status);

CREATE TABLE IF NOT EXISTS banners (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL DEFAULT '',
  image      TEXT NOT NULL,
  link       TEXT NOT NULL DEFAULT '',
  sort       INTEGER NOT NULL DEFAULT 0,
  status     TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
`);

module.exports = db;
