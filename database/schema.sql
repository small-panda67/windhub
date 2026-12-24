-- ============================================================
-- 风枢 WindHub · 数据库结构（MySQL 8.0+）
-- 文件：03_数据库/schema.sql
-- 说明：与《01_毕业设计策划说明.md》第 7 章字段规格逐字对应。
-- 执行：mysql -u root -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS `windhub`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `windhub`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 按依赖逆序清理，便于反复执行
DROP TABLE IF EXISTS `user_vip_order`;
DROP TABLE IF EXISTS `user_verification_code`;
DROP TABLE IF EXISTS `user_account`;
DROP TABLE IF EXISTS `admin_operation_log`;
DROP TABLE IF EXISTS `alarm_log`;
DROP TABLE IF EXISTS `simulation_record`;
DROP TABLE IF EXISTS `media_asset`;
DROP TABLE IF EXISTS `site_setting`;
DROP TABLE IF EXISTS `turbine_part`;
DROP TABLE IF EXISTS `turbine_site`;
DROP TABLE IF EXISTS `turbine_model`;
DROP TABLE IF EXISTS `knowledge_article`;
DROP TABLE IF EXISTS `exhibit`;
DROP TABLE IF EXISTS `category`;
DROP TABLE IF EXISTS `admin_user`;

SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
-- 1. admin_user 管理员
-- ------------------------------------------------------------
CREATE TABLE `admin_user` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username`      VARCHAR(32)  NOT NULL COMMENT '登录名',
  `password_hash` VARCHAR(100) NOT NULL COMMENT 'bcryptjs cost=10',
  `display_name`  VARCHAR(32)  NOT NULL COMMENT '显示名',
  `role`          ENUM('editor','super') NOT NULL DEFAULT 'editor',
  `status`        TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '1 启用 / 0 禁用',
  `last_login_at` DATETIME     NULL,
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='管理员';

-- ------------------------------------------------------------
-- 2. category 科普分类
-- ------------------------------------------------------------
CREATE TABLE `category` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`        VARCHAR(50)  NOT NULL COMMENT 'wind-resource 等',
  `name`        VARCHAR(40)  NOT NULL COMMENT '中文名',
  `en_name`     VARCHAR(60)  NOT NULL COMMENT '英文名',
  `icon_key`    VARCHAR(30)  NOT NULL COMMENT 'wind/tower/bolt/grid/shield/leaf',
  `description` VARCHAR(200) NOT NULL COMMENT '一句话导语',
  `sort_order`  SMALLINT     NOT NULL DEFAULT 0,
  `status`      TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_category_slug` (`slug`),
  KEY `idx_category_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='科普分类';

-- ------------------------------------------------------------
-- 3. exhibit 科普展项
-- ------------------------------------------------------------
CREATE TABLE `exhibit` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`         VARCHAR(80)  NOT NULL COMMENT '路由参数',
  `title`        VARCHAR(80)  NOT NULL,
  `category_id`  INT UNSIGNED NOT NULL,
  `summary`      VARCHAR(200) NOT NULL COMMENT '卡片摘要',
  `cover_key`    VARCHAR(40)  NOT NULL COMMENT '程序化封面标识',
  `cover_palette` VARCHAR(30) NOT NULL COMMENT '封面配色 key',
  `content`      MEDIUMTEXT   NOT NULL COMMENT 'Markdown 正文',
  `tags`         VARCHAR(200) NOT NULL DEFAULT '' COMMENT '逗号分隔',
  `read_minutes` SMALLINT UNSIGNED NOT NULL DEFAULT 5,
  `featured`     TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '首页精选',
  `status`       ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  `view_count`   INT UNSIGNED NOT NULL DEFAULT 0,
  `published_at` DATETIME     NULL,
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_exhibit_slug` (`slug`),
  KEY `idx_exhibit_category` (`category_id`),
  KEY `idx_exhibit_status_sort` (`status`, `featured`, `published_at`),
  CONSTRAINT `fk_exhibit_category` FOREIGN KEY (`category_id`)
    REFERENCES `category` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='科普展项';

-- ------------------------------------------------------------
-- 4. knowledge_article 科普文章
-- ------------------------------------------------------------
CREATE TABLE `knowledge_article` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`          VARCHAR(80)  NOT NULL,
  `title`         VARCHAR(100) NOT NULL,
  `category_id`   INT UNSIGNED NOT NULL,
  `summary`       VARCHAR(240) NOT NULL,
  `cover_key`     VARCHAR(40)  NOT NULL,
  `cover_palette` VARCHAR(30)  NOT NULL,
  `content`       MEDIUMTEXT   NOT NULL COMMENT 'Markdown 正文',
  `tags`          VARCHAR(200) NOT NULL DEFAULT '',
  `read_minutes`  SMALLINT UNSIGNED NOT NULL DEFAULT 5,
  `author`        VARCHAR(40)  NOT NULL DEFAULT '风枢编辑部',
  `status`        ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  `view_count`    INT UNSIGNED NOT NULL DEFAULT 0,
  `published_at`  DATETIME     NULL,
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_article_slug` (`slug`),
  KEY `idx_article_category` (`category_id`),
  KEY `idx_article_status` (`status`, `published_at`),
  CONSTRAINT `fk_article_category` FOREIGN KEY (`category_id`)
    REFERENCES `category` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='科普文章';

-- ------------------------------------------------------------
-- 5. turbine_model 机型
-- ------------------------------------------------------------
CREATE TABLE `turbine_model` (
  `id`               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code`             VARCHAR(30)  NOT NULL COMMENT 'WH-2000-100',
  `name`             VARCHAR(60)  NOT NULL COMMENT '2.0 MW 双馈机型',
  `rated_power_kw`   DECIMAL(10,2) NOT NULL,
  `rotor_diameter_m` DECIMAL(6,2)  NOT NULL,
  `hub_height_m`     DECIMAL(6,2)  NOT NULL,
  `cut_in_ms`        DECIMAL(4,1)  NOT NULL,
  `rated_wind_ms`    DECIMAL(4,1)  NOT NULL,
  `cut_out_ms`       DECIMAL(4,1)  NOT NULL,
  `power_curve`      JSON         NOT NULL COMMENT '[[风速,功率kW],...]',
  `rpm_rated`        DECIMAL(5,2) NOT NULL,
  `generator_type`   VARCHAR(40)  NOT NULL COMMENT '双馈异步/直驱永磁/半直驱',
  `description`      VARCHAR(300) NOT NULL,
  `status`           TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_model_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='机型';

-- ------------------------------------------------------------
-- 6. turbine_site 机位
-- ------------------------------------------------------------
CREATE TABLE `turbine_site` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code`       VARCHAR(10)  NOT NULL COMMENT 'T01–T09',
  `model_id`   INT UNSIGNED NOT NULL,
  `line_code`  CHAR(1)      NOT NULL COMMENT 'A/B/C',
  `x_m`        DECIMAL(8,2) NOT NULL COMMENT '东向坐标',
  `z_m`        DECIMAL(8,2) NOT NULL COMMENT '南向坐标',
  `enabled`    TINYINT(1)   NOT NULL DEFAULT 1,
  `fault_code` VARCHAR(30)  NULL COMMENT '默认无',
  `sort_order` SMALLINT     NOT NULL DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_site_code` (`code`),
  KEY `idx_site_model` (`model_id`),
  CONSTRAINT `fk_site_model` FOREIGN KEY (`model_id`)
    REFERENCES `turbine_model` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='机位';

-- ------------------------------------------------------------
-- 7. turbine_part 部件资料
-- ------------------------------------------------------------
CREATE TABLE `turbine_part` (
  `id`                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code`               VARCHAR(30)  NOT NULL COMMENT 'gearbox',
  `name`               VARCHAR(40)  NOT NULL,
  `en_name`            VARCHAR(60)  NOT NULL,
  `category`           ENUM('结构件','传动链','电气系统','控制系统') NOT NULL,
  `position_desc`      VARCHAR(80)  NOT NULL,
  `summary`            VARCHAR(300) NOT NULL,
  `structure_detail`   TEXT         NOT NULL COMMENT '结构说明 Markdown',
  `principle_detail`   TEXT         NOT NULL COMMENT '工作原理',
  `maintenance_detail` TEXT         NOT NULL COMMENT '运维要点',
  `specs`              JSON         NOT NULL COMMENT '[{"label":"速比","value":"1:97"}]',
  `sort_order`         SMALLINT     NOT NULL DEFAULT 0 COMMENT '拆解顺序',
  `status`             TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_part_code` (`code`),
  KEY `idx_part_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='部件资料';

-- ------------------------------------------------------------
-- 8. simulation_record 仿真记录
-- ------------------------------------------------------------
CREATE TABLE `simulation_record` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `scenario_code`   VARCHAR(40)  NULL COMMENT '预设工况 code',
  `title`           VARCHAR(80)  NOT NULL,
  `wind_speed`      DECIMAL(5,2) NOT NULL COMMENT '10m 参考风速 m/s',
  `wind_dir`        SMALLINT UNSIGNED NOT NULL COMMENT '0–359',
  `air_density`     DECIMAL(5,3) NOT NULL DEFAULT 1.225,
  `alpha`           DECIMAL(4,3) NOT NULL DEFAULT 0.140 COMMENT '风切变指数',
  `time_factor`     SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `params`          JSON         NOT NULL COMMENT '完整输入快照',
  `result`          JSON         NOT NULL COMMENT 'FarmResult 快照',
  `farm_power_kw`   DECIMAL(10,2) NOT NULL,
  `capacity_factor` DECIMAL(5,2)  NOT NULL COMMENT '百分比',
  `energy_kwh`      DECIMAL(12,2) NOT NULL DEFAULT 0,
  `operator_id`     INT UNSIGNED NULL,
  `source`          ENUM('visitor','admin','scenario') NOT NULL DEFAULT 'visitor',
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_record_created` (`created_at`),
  KEY `idx_record_scenario` (`scenario_code`),
  KEY `idx_record_source` (`source`),
  KEY `idx_record_operator` (`operator_id`),
  CONSTRAINT `fk_record_operator` FOREIGN KEY (`operator_id`)
    REFERENCES `admin_user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='仿真记录';

-- ------------------------------------------------------------
-- 9. alarm_log 告警记录
-- ------------------------------------------------------------
CREATE TABLE `alarm_log` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `level`       ENUM('critical','warning','info') NOT NULL,
  `type`        VARCHAR(40)  NOT NULL COMMENT 'line-overload/turbine-fault/cut-out/wake/wind-high',
  `target`      VARCHAR(40)  NOT NULL COMMENT 'C / T05 / farm',
  `message`     VARCHAR(200) NOT NULL COMMENT '展示文案',
  `detail`      JSON         NULL COMMENT '阈值、当前值',
  `record_id`   INT UNSIGNED NULL,
  `status`      ENUM('active','resolved') NOT NULL DEFAULT 'active',
  `occurred_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` DATETIME     NULL,
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_alarm_status_time` (`status`, `occurred_at`),
  KEY `idx_alarm_level` (`level`),
  KEY `idx_alarm_record` (`record_id`),
  CONSTRAINT `fk_alarm_record` FOREIGN KEY (`record_id`)
    REFERENCES `simulation_record` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='告警记录';

-- ------------------------------------------------------------
-- 10. site_setting 系统设置
-- ------------------------------------------------------------
CREATE TABLE `site_setting` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `setting_key`   VARCHAR(60)  NOT NULL COMMENT 'sim.defaultWindSpeed',
  `setting_value` VARCHAR(500) NOT NULL COMMENT '统一存字符串',
  `description`   VARCHAR(200) NOT NULL DEFAULT '',
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_setting_key` (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统设置';

-- ------------------------------------------------------------
-- 11. media_asset 媒体资源
-- ------------------------------------------------------------
CREATE TABLE `media_asset` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `filename`      VARCHAR(120) NOT NULL COMMENT 'uuid.ext',
  `original_name` VARCHAR(200) NOT NULL,
  `mime_type`     VARCHAR(80)  NOT NULL,
  `size_bytes`    INT UNSIGNED NOT NULL COMMENT '<= 2MB',
  `width`         SMALLINT UNSIGNED NULL,
  `height`        SMALLINT UNSIGNED NULL,
  `url`           VARCHAR(255) NOT NULL COMMENT '/uploads/xxx.jpg',
  `uploaded_by`   INT UNSIGNED NULL,
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_media_created` (`created_at`),
  KEY `idx_media_uploader` (`uploaded_by`),
  CONSTRAINT `fk_media_uploader` FOREIGN KEY (`uploaded_by`)
    REFERENCES `admin_user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='媒体资源';

-- ------------------------------------------------------------
-- 12. admin_operation_log 操作日志（P2）
-- ------------------------------------------------------------
CREATE TABLE `admin_operation_log` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_id`    INT UNSIGNED NULL,
  `action`      VARCHAR(40)  NOT NULL COMMENT 'create/update/publish/delete/login',
  `target_type` VARCHAR(30)  NOT NULL COMMENT 'exhibit/article/category/part/setting',
  `target_id`   INT UNSIGNED NULL,
  `detail`      JSON         NULL,
  `ip`          VARCHAR(45)  NULL,
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_oplog_admin_time` (`admin_id`, `created_at`),
  KEY `idx_oplog_target` (`target_type`, `target_id`),
  CONSTRAINT `fk_oplog_admin` FOREIGN KEY (`admin_id`)
    REFERENCES `admin_user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='后台操作日志（P2）';

-- ------------------------------------------------------------
-- 13. user_account 普通用户
-- ------------------------------------------------------------
CREATE TABLE `user_account` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `phone`           VARCHAR(20)  NULL COMMENT '手机号',
  `email`           VARCHAR(120) NULL COMMENT '邮箱',
  `password_hash`   VARCHAR(100) NULL COMMENT 'bcryptjs；验证码注册可为空',
  `nickname`        VARCHAR(40)  NOT NULL COMMENT '昵称',
  `avatar_key`      VARCHAR(40)  NOT NULL DEFAULT 'turbine' COMMENT '头像图形键',
  `vip_level`       TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '0 普通 / 1 月卡 / 2 季卡 / 3 年卡',
  `vip_expire_at`   DATETIME     NULL COMMENT 'VIP 到期时间',
  `status`          TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '1 启用 / 0 禁用',
  `last_login_at`   DATETIME     NULL,
  `last_login_method` VARCHAR(20) NULL COMMENT 'password / phone / email',
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_phone` (`phone`),
  UNIQUE KEY `uk_user_email` (`email`),
  KEY `idx_user_vip` (`vip_expire_at`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='普通用户';

-- ------------------------------------------------------------
-- 14. user_verification_code 验证码
-- ------------------------------------------------------------
CREATE TABLE `user_verification_code` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `target`      VARCHAR(120) NOT NULL COMMENT '手机号或邮箱',
  `channel`     ENUM('phone','email') NOT NULL,
  `purpose`     ENUM('register','login','reset') NOT NULL DEFAULT 'login',
  `code_hash`   VARCHAR(100) NOT NULL,
  `expires_at`  DATETIME     NOT NULL,
  `used_at`     DATETIME     NULL,
  `attempts`    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `ip`          VARCHAR(45)  NULL,
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_code_lookup` (`target`, `purpose`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='验证码';

-- ------------------------------------------------------------
-- 15. user_vip_order VIP 订单（预留支付）
-- ------------------------------------------------------------
CREATE TABLE `user_vip_order` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_no`    VARCHAR(40)  NOT NULL,
  `user_id`     INT UNSIGNED NOT NULL,
  `plan_code`   VARCHAR(20)  NOT NULL,
  `plan_name`   VARCHAR(40)  NOT NULL,
  `amount`      DECIMAL(10,2) NOT NULL,
  `months`      TINYINT UNSIGNED NOT NULL,
  `status`      ENUM('pending','paid','cancelled') NOT NULL DEFAULT 'pending',
  `paid_at`     DATETIME     NULL,
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_vip_order_no` (`order_no`),
  KEY `idx_vip_order_user` (`user_id`, `created_at`),
  CONSTRAINT `fk_vip_order_user` FOREIGN KEY (`user_id`)
    REFERENCES `user_account` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='VIP 订单（预留支付）';

-- ============================================================
-- 完成。下一步执行 seed.sql 写入初始化数据。
-- ============================================================
