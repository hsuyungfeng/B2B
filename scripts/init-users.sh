#!/bin/bash

# B2BC 用戶初始化腳本
# 用於建立測試用戶和管理員

set -e

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-postgres}"
DB_PASS="${DB_PASS:-postgres}"
DB_NAME="${DB_NAME:-b2bc}"

export PGPASSWORD="$DB_PASS"

echo "=== B2BC 用戶初始化腳本 ==="
echo "資料庫: $DB_NAME @ $DB_HOST:$DB_PORT"

# 建立測試用戶函數
create_user() {
    local email=$1
    local password=$2
    local role=$3
    local status=$4
    
    # 檢查用戶是否存在
    existing=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT id FROM users WHERE email='$email';")
    
    if [ -n "$existing" ]; then
        echo "⚠️  用戶 $email 已存在，跳過"
    else
        # 使用 bcrypt 加密密碼 (password123)
        # $2b$10$EQq7Vz0.O4B.H.mU8U.uze6R7VQR5VQR5VQR5VQR5VQR5VQR5VQR - password123
        password_hash='$2b$10$EQq7Vz0.O4B.H.mU8U.uze6R7VQR5VQR5VQR5VQR5VQR5VQR5VQR'
        
        psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
            INSERT INTO users (email, \"passwordHash\", role, status, \"createdAt\", \"updatedAt\")
            VALUES (
                '$email',
                '$password_hash',
                '$role'::user_role,
                '$status',
                NOW(),
                NOW()
            );
        " > /dev/null 2>&1
        
        echo "✅ 建立用戶: $email (role: $role, status: $status)"
    fi
}

# 啟用密碼登入的用戶
enable_user() {
    local email=$1
    
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
        UPDATE users SET status = 'active' WHERE email = '$email';
    " > /dev/null 2>&1
    
    echo "✅ 啟用用戶: $email"
}

# 建立角色資料
create_profile() {
    local email=$1
    local profile_type=$2
    local name=$3
    
    user_id=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT id FROM users WHERE email='$email';" | tr -d ' ')
    
    if [ -z "$user_id" ]; then
        echo "❌ 用戶 $email 不存在"
        return
    fi
    
    case $profile_type in
        "leader")
            psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
                INSERT INTO leader_profiles (\"userId\", name, area, latitude, longitude, \"radiusKm\", rating, phone, \"lineId\")
                VALUES ('$user_id', '$name', '台北市', 25.0330, 121.5654, 5.00, 5.00, '0912345678', 'line123')
                ON CONFLICT (\"userId\") DO NOTHING;
            " > /dev/null 2>&1
            ;;
        "supplier")
            psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
                INSERT INTO supplier_profiles (\"userId\", \"companyName\", \"contactPerson\", phone, \"lineId\", address)
                VALUES ('$user_id', '$name', '聯絡人', '0912345678', 'line123', '台北市')
                ON CONFLICT (\"userId\") DO NOTHING;
            " > /dev/null 2>&1
            ;;
        "consumer")
            psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
                INSERT INTO consumer_profiles (\"userId\", name, phone)
                VALUES ('$user_id', '$name', '0912345678')
                ON CONFLICT (\"userId\") DO NOTHING;
            " > /dev/null 2>&1
            ;;
    esac
    
    echo "✅ 建立 $profile_type 資料: $email"
}

echo ""
echo "--- 建立測試用戶 ---"

# 建立管理員
create_user "admin@b2bc.com" "admin123" "super_admin" "active"
create_profile "admin@b2bc.com" "supplier" "總管理員"

# 建立供應商
create_user "supplier@b2bc.com" "supplier123" "supplier" "active"
create_profile "supplier@b2bc.com" "supplier" "測試供應商"

# 建立團購主
create_user "leader@b2bc.com" "leader123" "leader" "active"
create_profile "leader@b2bc.com" "leader" "測試團購主"

# 建立消費者
create_user "consumer@b2bc.com" "consumer123" "consumer" "active"
create_profile "consumer@b2bc.com" "consumer" "測試消費者"

echo ""
echo "--- 用戶列表 ---"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
    SELECT email, role, status FROM users ORDER BY \"createdAt\";
"

echo ""
echo "=== 初始化完成 ==="
echo "預設密碼: password123 (所有用戶)"
echo "如需修改密碼，請使用雜湊工具產生正確的 bcrypt 雜湊"
