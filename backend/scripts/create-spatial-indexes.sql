-- PostGIS 空間索引建立腳本

-- 啟用 PostGIS 擴展
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- leader_profiles 位置索引
CREATE INDEX IF NOT EXISTS idx_leader_profiles_location 
ON leader_profiles 
USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- supplier_profiles 位置索引  
CREATE INDEX IF NOT EXISTS idx_supplier_profiles_location
ON supplier_profiles
USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- consumer_profiles 位置索引
CREATE INDEX IF NOT EXISTS idx_consumer_profiles_location
ON consumer_profiles
USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- 建立組合索引提升查詢效能
CREATE INDEX IF NOT EXISTS idx_b2c_products_active_location
ON b2c_products (status, leader_id)
WHERE status = 'active';

-- 查詢效能分析
EXPLAIN ANALYZE
SELECT COUNT(*) FROM leader_profiles 
WHERE ST_DWithin(
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography,
    ST_SetSRID(ST_MakePoint(121.565, 25.033), 4326)::geography,
    5000
);