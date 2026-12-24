-- 风枢 WindHub · 普通用户体系（可重复执行）
USE `windhub`;

CREATE TABLE IF NOT EXISTS `user_account` (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='普通用户';

CREATE TABLE IF NOT EXISTS `user_verification_code` (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='验证码';

CREATE TABLE IF NOT EXISTS `user_vip_order` (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='VIP 订单（预留支付）';
