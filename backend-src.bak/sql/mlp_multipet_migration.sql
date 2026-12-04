-- ============================================================
-- 多宠物迁移：解除 t_pet 的「一人一只」唯一约束
-- 背景：原表 UNIQUE KEY uk_user(user_id) 限制每个用户只能有 1 只宠物，
--       导致领养第二只时报「你已经有一只宠物了，对它好一点！」
-- 做法：把唯一索引换成普通索引，允许同一用户多条宠物记录。
-- 兼容：不影响已有数据，uid 相同、不同 id 的多条记录可共存。
-- 执行：mysql -uroot -p123456 mlp_login < mlp_multipet_migration.sql
-- 日期：2026-12-12
-- ============================================================

-- 1) 保险起见，先备份（也可手动用 mysqldump）
-- mysqldump -uroot -p123456 mlp_login t_pet > t_pet_backup.sql

-- 2) 删除唯一索引（若存在），加普通索引
ALTER TABLE t_pet DROP INDEX uk_user;
ALTER TABLE t_pet ADD INDEX idx_user (user_id);

-- 3) 验证：Non_unique 应为 1（普通索引），不再是 0（唯一）
-- SHOW INDEX FROM t_pet;
