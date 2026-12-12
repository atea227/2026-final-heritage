-- 拾遗 · 非遗文化数字化展示平台 MySQL 建表脚本
-- 与 SQLite 版(docs/00-数据库设计.md)字段、索引一一对应,仅类型写法按 MySQL 习惯调整
-- 开发验收环境默认使用 SQLite;切换 MySQL 时替换 server/src/db.js 连接层即可,接口层零改动

CREATE DATABASE IF NOT EXISTS shiyi_heritage DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shiyi_heritage;

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  nickname      VARCHAR(50)  NOT NULL DEFAULT '',
  role          VARCHAR(20)  NOT NULL DEFAULT 'admin',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS heritage (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(100) NOT NULL,
  category   VARCHAR(20)  NOT NULL COMMENT '民间美术/传统戏剧/传统技艺/民俗',
  province   VARCHAR(20)  NOT NULL DEFAULT '',
  era        VARCHAR(20)  NOT NULL DEFAULT '' COMMENT '先秦/汉唐/宋元/明清/传承至今',
  level      VARCHAR(20)  NOT NULL DEFAULT '国家级',
  summary    VARCHAR(200) NOT NULL DEFAULT '',
  content    TEXT,
  cover      VARCHAR(200) NOT NULL DEFAULT '',
  views      INT NOT NULL DEFAULT 0,
  status     VARCHAR(20) NOT NULL DEFAULT 'published' COMMENT 'published/draft',
  sort       INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_heritage_category (category),
  INDEX idx_heritage_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS heritage_media (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  heritage_id INT NOT NULL,
  type        VARCHAR(10) NOT NULL COMMENT 'image/audio/video',
  title       VARCHAR(100) NOT NULL DEFAULT '',
  url         VARCHAR(300) NOT NULL,
  sort        INT NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_media_heritage FOREIGN KEY (heritage_id) REFERENCES heritage(id) ON DELETE CASCADE,
  INDEX idx_media_heritage (heritage_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS comments (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  heritage_id INT NOT NULL,
  nickname    VARCHAR(50) NOT NULL,
  content     VARCHAR(500) NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT 'pending/approved/rejected',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_heritage FOREIGN KEY (heritage_id) REFERENCES heritage(id) ON DELETE CASCADE,
  INDEX idx_comments_heritage (heritage_id),
  INDEX idx_comments_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS banners (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(100) NOT NULL DEFAULT '',
  image      VARCHAR(300) NOT NULL,
  link       VARCHAR(300) NOT NULL DEFAULT '',
  sort       INT NOT NULL DEFAULT 0,
  status     VARCHAR(20) NOT NULL DEFAULT 'published',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 种子数据请运行后端的 seed 逻辑(SQLite 自动灌入);
-- 如需 MySQL 初始化,可参照 docs/00-数据库设计.md 第 4 节的数据清单执行 INSERT。
