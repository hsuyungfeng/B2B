-- 查詢優化腳本

-- 1. 5km 範圍內活躍產品查詢（優化版）
CREATE OR REPLACE FUNCTION get_products_nearby(
    user_lng float,
    user_lat float,
    radius_meters integer DEFAULT 5000
)
RETURNS TABLE (
    product_id text,
    product_name text,
    leader_name text,
    distance_meters float,
    price decimal
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id::text as product_id,
        p.name::text as product_name,
        lp.display_name::text as leader_name,
        ST_Distance(
            ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
            ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
        ) as distance_meters,
        p.current_price as price
    FROM b2c_products p
    JOIN leader_profiles lp ON p.leader_id = lp.id
    WHERE p.status = 'active'
    AND ST_DWithin(
        ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
        ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
        radius_meters
    )
    ORDER BY distance_meters ASC;
END;
$$ LANGUAGE plpgsql;

-- 2. 熱門區域分析查詢
CREATE OR REPLACE VIEW hotspot_analysis AS
SELECT 
    ST_AsText(ST_Centroid(ST_Collect(
        ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
    ))) as center_point,
    COUNT(*) as leader_count,
    ROUND(AVG(
        (SELECT COUNT(*) FROM b2c_products WHERE leader_id = lp.id AND status = 'active')
    )) as avg_active_products
FROM leader_profiles lp
GROUP BY ST_SnapToGrid(ST_SetSRID(ST_MakePoint(longitude, latitude), 4326), 0.01);

-- 3. 查詢效能監控
CREATE TABLE IF NOT EXISTS query_performance_log (
    id SERIAL PRIMARY KEY,
    query_type TEXT,
    execution_time_ms INTEGER,
    rows_returned INTEGER,
    executed_at TIMESTAMP DEFAULT NOW()
);

-- 建立索引
CREATE INDEX IF NOT EXISTS idx_query_performance_type_time 
ON query_performance_log (query_type, executed_at);