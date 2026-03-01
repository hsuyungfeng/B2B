#!/bin/bash

# B2BC 平台生產環境部署腳本
# 使用方式: ./deploy-production.sh [環境變數檔案]

set -e

# 顏色定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日誌函數
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 檢查 Docker 和 Docker Compose
check_prerequisites() {
    log_info "檢查系統必要條件..."
    
    if ! command -v docker &> /dev/null; then
        log_error "Docker 未安裝"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        log_error "Docker Compose 未安裝"
        exit 1
    fi
    
    log_success "必要條件檢查通過"
}

# 載入環境變數
load_environment() {
    local env_file="${1:-.env.production}"
    
    if [ ! -f "$env_file" ]; then
        log_error "環境變數檔案 $env_file 不存在"
        log_info "請建立環境變數檔案或指定正確的路徑"
        exit 1
    fi
    
    log_info "載入環境變數: $env_file"
    source "$env_file"
    
    # 檢查必要環境變數
    local required_vars=("DB_PASSWORD" "REDIS_PASSWORD" "JWT_SECRET" "GRAFANA_PASSWORD")
    local missing_vars=()
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done
    
    if [ ${#missing_vars[@]} -gt 0 ]; then
        log_error "缺少必要環境變數: ${missing_vars[*]}"
        exit 1
    fi
    
    log_success "環境變數載入完成"
}

# 建立資料庫初始化腳本
setup_database_init() {
    log_info "設定資料庫初始化腳本..."
    
    local init_dir="init-scripts/production"
    mkdir -p "$init_dir"
    
    cat > "$init_dir/01-init-schema.sql" << 'EOF'
-- B2BC 平台生產環境資料庫初始化腳本
-- 建立擴展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 設定搜尋路徑
SET search_path TO public;

-- 建立使用者角色
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'b2bc_app_user') THEN
        CREATE ROLE b2bc_app_user WITH LOGIN PASSWORD '${APP_DB_PASSWORD}' NOSUPERUSER INHERIT NOCREATEDB NOCREATEROLE NOREPLICATION;
    END IF;
END
$$;

-- 授予權限
GRANT CONNECT ON DATABASE b2bc_production TO b2bc_app_user;
GRANT USAGE ON SCHEMA public TO b2bc_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO b2bc_app_user;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO b2bc_app_user;

-- 設定預設權限
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO b2bc_app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE ON SEQUENCES TO b2bc_app_user;
EOF
    
    log_success "資料庫初始化腳本建立完成"
}

# 建立生產環境 .env 檔案範本
create_env_template() {
    log_info "建立環境變數範本..."
    
    cat > .env.production.template << 'EOF'
# B2BC 平台生產環境配置
# 請將此檔案複製為 .env.production 並填入實際值

# 資料庫配置
DB_PASSWORD=your_secure_database_password
APP_DB_PASSWORD=your_app_database_password

# Redis 配置
REDIS_PASSWORD=your_secure_redis_password

# JWT 配置
JWT_SECRET=your_secure_jwt_secret_key_at_least_32_chars
JWT_EXPIRES_IN=24h

# Grafana 配置
GRAFANA_PASSWORD=your_secure_grafana_password

# 監控告警配置 (選填)
SMTP_PASSWORD=your_smtp_password_for_alerts
SLACK_WEBHOOK_URL=your_slack_webhook_url

# API 配置
API_PORT=3000
LOG_LEVEL=info

# 應用配置
REACT_APP_API_URL=http://localhost:3000
REACT_APP_ENV=production
EOF
    
    log_success "環境變數範本建立完成"
    log_warning "請編輯 .env.production 檔案並填入實際的密碼和配置"
}

# 建立 Docker 生產環境映像
build_production_images() {
    log_info "建立生產環境 Docker 映像..."
    
    # API 伺服器
    log_info "建立 API 伺服器映像..."
    docker build -f api-server/Dockerfile.production -t b2bc-api-prod:latest ./api-server
    
    # 管理後台
    log_info "建立管理後台映像..."
    docker build -f admin-web/Dockerfile.production -t b2bc-admin-prod:latest ./admin-web
    
    log_success "Docker 映像建立完成"
}

# 啟動生產環境
start_production() {
    log_info "啟動生產環境..."
    
    docker-compose -f docker-compose.production.yml up -d
    
    log_success "生產環境啟動完成"
    log_info "服務監控:"
    log_info "  - API 伺服器: http://localhost:3000"
    log_info "  - 管理後台: http://localhost"
    log_info "  - Prometheus: http://localhost:9090"
    log_info "  - Grafana: http://localhost:3001 (admin/${GRAFANA_PASSWORD})"
    log_info "  - Alertmanager: http://localhost:9093"
}

# 停止生產環境
stop_production() {
    log_info "停止生產環境..."
    
    docker-compose -f docker-compose.production.yml down
    
    log_success "生產環境已停止"
}

# 重啟生產環境
restart_production() {
    log_info "重啟生產環境..."
    
    docker-compose -f docker-compose.production.yml restart
    
    log_success "生產環境已重啟"
}

# 查看日誌
view_logs() {
    local service="${1:-}"
    
    if [ -z "$service" ]; then
        log_info "顯示所有服務日誌 (Ctrl+C 退出)..."
        docker-compose -f docker-compose.production.yml logs -f
    else
        log_info "顯示 $service 服務日誌 (Ctrl+C 退出)..."
        docker-compose -f docker-compose.production.yml logs -f "$service"
    fi
}

# 檢查服務狀態
check_status() {
    log_info "檢查服務狀態..."
    
    docker-compose -f docker-compose.production.yml ps
    
    log_info "健康檢查..."
    docker-compose -f docker-compose.production.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"
}

# 備份資料庫
backup_database() {
    local backup_dir="backups"
    local timestamp=$(date +"%Y%m%d_%H%M%S")
    local backup_file="$backup_dir/b2bc_production_$timestamp.sql.gz"
    
    mkdir -p "$backup_dir"
    
    log_info "備份資料庫到: $backup_file"
    
    docker-compose -f docker-compose.production.yml exec -T postgres \
        pg_dump -U b2bc_admin b2bc_production | gzip > "$backup_file"
    
    if [ $? -eq 0 ]; then
        log_success "資料庫備份完成: $backup_file"
    else
        log_error "資料庫備份失敗"
    fi
}

# 顯示使用說明
show_usage() {
    echo "B2BC 平台生產環境部署腳本"
    echo ""
    echo "使用方式: $0 [命令] [選項]"
    echo ""
    echo "命令:"
    echo "  init                初始化生產環境 (建立配置檔案)"
    echo "  build               建立 Docker 映像"
    echo "  start               啟動生產環境"
    echo "  stop                停止生產環境"
    echo "  restart             重啟生產環境"
    echo "  status              檢查服務狀態"
    echo "  logs [服務名稱]     查看日誌"
    echo "  backup              備份資料庫"
    echo "  full-deploy         完整部署 (初始化 + 建立 + 啟動)"
    echo ""
    echo "選項:"
    echo "  --env-file FILE     指定環境變數檔案 (預設: .env.production)"
    echo ""
    echo "範例:"
    echo "  $0 init                     # 初始化生產環境"
    echo "  $0 build                    # 建立 Docker 映像"
    echo "  $0 start --env-file .env    # 使用指定環境變數啟動"
    echo "  $0 full-deploy              # 完整部署"
}

# 主函數
main() {
    local command="$1"
    local env_file=".env.production"
    
    # 解析參數
    shift
    while [[ $# -gt 0 ]]; do
        case $1 in
            --env-file)
                env_file="$2"
                shift 2
                ;;
            *)
                shift
                ;;
        esac
    done
    
    case "$command" in
        init)
            check_prerequisites
            create_env_template
            setup_database_init
            ;;
        build)
            check_prerequisites
            load_environment "$env_file"
            build_production_images
            ;;
        start)
            check_prerequisites
            load_environment "$env_file"
            start_production
            ;;
        stop)
            check_prerequisites
            stop_production
            ;;
        restart)
            check_prerequisites
            load_environment "$env_file"
            restart_production
            ;;
        status)
            check_prerequisites
            check_status
            ;;
        logs)
            check_prerequisites
            view_logs "$2"
            ;;
        backup)
            check_prerequisites
            backup_database
            ;;
        full-deploy)
            check_prerequisites
            load_environment "$env_file"
            create_env_template
            setup_database_init
            build_production_images
            start_production
            check_status
            ;;
        *)
            show_usage
            exit 1
            ;;
    esac
}

# 執行主函數
main "$@"