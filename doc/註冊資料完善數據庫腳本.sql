-- 註冊資料完善數據庫腳本
-- 創建驗證相關表結構

-- 1. 創建 user_verifications 表
CREATE TABLE IF NOT EXISTS user_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    verification_level VARCHAR(20) NOT NULL DEFAULT 'level_0',
    verification_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    real_name VARCHAR(255),
    id_number VARCHAR(10) UNIQUE,
    birth_date DATE,
    tax_id VARCHAR(8) UNIQUE,
    company_name VARCHAR(255),
    company_address TEXT,
    company_phone VARCHAR(50),
    is_verified_by_email BOOLEAN DEFAULT FALSE,
    is_verified_by_app BOOLEAN DEFAULT FALSE,
    email_verified_at TIMESTAMP,
    app_verified_at TIMESTAMP,
    verification_expires_at TIMESTAMP,
    rejection_reason TEXT,
    reviewed_by VARCHAR(255),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. 創建 verification_documents 表
CREATE TABLE IF NOT EXISTS verification_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    document_type VARCHAR(50) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    file_mime_type VARCHAR(100) NOT NULL,
    review_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    review_notes TEXT,
    reviewed_by VARCHAR(255),
    reviewed_at TIMESTAMP,
    is_primary BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. 創建 supplier_company_info 表
CREATE TABLE IF NOT EXISTS supplier_company_info (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    company_type VARCHAR(100) NOT NULL,
    business_scope TEXT NOT NULL,
    establishment_date DATE NOT NULL,
    capital_amount DECIMAL(15,2) NOT NULL,
    employee_count INTEGER NOT NULL,
    annual_revenue DECIMAL(15,2),
    bank_name VARCHAR(100) NOT NULL,
    bank_account_number VARCHAR(50) NOT NULL,
    bank_account_holder VARCHAR(100) NOT NULL,
    contact_person VARCHAR(100) NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(50) NOT NULL,
    website VARCHAR(255),
    business_hours VARCHAR(255),
    delivery_areas JSONB,
    minimum_order_amount DECIMAL(10,2) DEFAULT 0,
    delivery_fee DECIMAL(10,2) DEFAULT 0,
    return_policy TEXT,
    quality_certifications JSONB,
    is_verified_supplier BOOLEAN DEFAULT FALSE,
    supplier_rating DECIMAL(3,2) DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    success_rate DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. 創建索引以提高查詢性能
CREATE INDEX IF NOT EXISTS idx_user_verifications_user_id ON user_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_verifications_status ON user_verifications(verification_status);
CREATE INDEX IF NOT EXISTS idx_user_verifications_level ON user_verifications(verification_level);
CREATE INDEX IF NOT EXISTS idx_user_verifications_expires ON user_verifications(verification_expires_at);

CREATE INDEX IF NOT EXISTS idx_verification_documents_user_id ON verification_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_documents_type ON verification_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_verification_documents_status ON verification_documents(review_status);
CREATE INDEX IF NOT EXISTS idx_verification_documents_primary ON verification_documents(is_primary) WHERE is_primary = TRUE;

CREATE INDEX IF NOT EXISTS idx_supplier_company_info_user_id ON supplier_company_info(user_id);
CREATE INDEX IF NOT EXISTS idx_supplier_company_info_verified ON supplier_company_info(is_verified_supplier) WHERE is_verified_supplier = TRUE;

-- 5. 創建觸發器自動更新 updated_at 時間戳
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_verifications_updated_at 
    BEFORE UPDATE ON user_verifications 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_verification_documents_updated_at 
    BEFORE UPDATE ON verification_documents 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_supplier_company_info_updated_at 
    BEFORE UPDATE ON supplier_company_info 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 6. 添加約束檢查
ALTER TABLE user_verifications 
    ADD CONSTRAINT chk_verification_level 
    CHECK (verification_level IN ('level_0', 'level_1', 'level_2', 'level_3'));

ALTER TABLE user_verifications 
    ADD CONSTRAINT chk_verification_status 
    CHECK (verification_status IN ('pending', 'verified', 'rejected', 'expired'));

ALTER TABLE verification_documents 
    ADD CONSTRAINT chk_document_type 
    CHECK (document_type IN ('id_card_front', 'id_card_back', 'business_license', 'tax_registration', 'bank_statement', 'other'));

ALTER TABLE verification_documents 
    ADD CONSTRAINT chk_review_status 
    CHECK (review_status IN ('pending', 'approved', 'rejected', 'needs_revision'));

-- 7. 添加視圖用於報表查詢
CREATE OR REPLACE VIEW verification_summary_view AS
SELECT 
    uv.user_id,
    u.email,
    u.role,
    uv.verification_level,
    uv.verification_status,
    uv.real_name,
    uv.created_at as verification_created_at,
    COUNT(DISTINCT vd.id) as total_documents,
    COUNT(DISTINCT CASE WHEN vd.review_status = 'approved' THEN vd.id END) as approved_documents,
    COUNT(DISTINCT CASE WHEN vd.review_status = 'pending' THEN vd.id END) as pending_documents
FROM user_verifications uv
JOIN users u ON uv.user_id = u.id
LEFT JOIN verification_documents vd ON uv.user_id = vd.user_id
GROUP BY uv.user_id, u.email, u.role, uv.verification_level, uv.verification_status, uv.real_name, uv.created_at;

-- 8. 添加函數用於檢查驗證等級
CREATE OR REPLACE FUNCTION check_verification_level(user_id UUID, required_level VARCHAR)
RETURNS BOOLEAN AS $$
DECLARE
    current_level VARCHAR;
    level_map JSONB := '{"level_0": 0, "level_1": 1, "level_2": 2, "level_3": 3}'::JSONB;
    current_value INTEGER;
    required_value INTEGER;
BEGIN
    SELECT verification_level INTO current_level
    FROM user_verifications
    WHERE user_id = $1;
    
    IF current_level IS NULL THEN
        RETURN FALSE;
    END IF;
    
    current_value := (level_map->>current_level)::INTEGER;
    required_value := (level_map->>$2)::INTEGER;
    
    RETURN current_value >= required_value;
END;
$$ LANGUAGE plpgsql;

-- 9. 添加函數用於自動升級驗證等級
CREATE OR REPLACE FUNCTION auto_upgrade_verification_level(user_id UUID)
RETURNS VOID AS $$
DECLARE
    has_id_front BOOLEAN;
    has_id_back BOOLEAN;
    has_business_license BOOLEAN;
    has_tax_registration BOOLEAN;
    current_level VARCHAR;
BEGIN
    -- 檢查身份證文件
    SELECT EXISTS(
        SELECT 1 FROM verification_documents 
        WHERE user_id = $1 
        AND document_type IN ('id_card_front', 'id_card_back') 
        AND review_status = 'approved'
    ) INTO has_id_front;
    
    SELECT EXISTS(
        SELECT 1 FROM verification_documents 
        WHERE user_id = $1 
        AND document_type IN ('id_card_back') 
        AND review_status = 'approved'
    ) INTO has_id_back;
    
    -- 檢查營業文件
    SELECT EXISTS(
        SELECT 1 FROM verification_documents 
        WHERE user_id = $1 
        AND document_type IN ('business_license') 
        AND review_status = 'approved'
    ) INTO has_business_license;
    
    SELECT EXISTS(
        SELECT 1 FROM verification_documents 
        WHERE user_id = $1 
        AND document_type IN ('tax_registration') 
        AND review_status = 'approved'
    ) INTO has_tax_registration;
    
    -- 獲取當前等級
    SELECT verification_level INTO current_level
    FROM user_verifications
    WHERE user_id = $1;
    
    -- 升級邏輯
    IF current_level = 'level_1' AND has_id_front AND has_id_back THEN
        UPDATE user_verifications 
        SET verification_level = 'level_2'
        WHERE user_id = $1;
    ELSIF current_level = 'level_2' AND (has_business_license OR has_tax_registration) THEN
        UPDATE user_verifications 
        SET verification_level = 'level_3'
        WHERE user_id = $1;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 10. 創建觸發器在文件審核通過時自動升級等級
CREATE OR REPLACE FUNCTION trigger_auto_upgrade_verification_level()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.review_status = 'approved' AND OLD.review_status != 'approved' THEN
        PERFORM auto_upgrade_verification_level(NEW.user_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_verification_documents_approved
    AFTER UPDATE OF review_status ON verification_documents
    FOR EACH ROW
    WHEN (NEW.review_status = 'approved')
    EXECUTE FUNCTION trigger_auto_upgrade_verification_level();

-- 完成消息
SELECT '註冊資料完善數據庫結構創建完成' as message;