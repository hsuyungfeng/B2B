# Gemin 統購雲平台 - 故障排除手冊

## 📋 概述

本文檔提供 Gemin 統購雲平台的故障排除指南，涵蓋常見問題、錯誤訊息解決方案和緊急處理流程。適用於技術支援團隊、系統管理員和平台營運人員。

## 🚨 緊急處理流程

### 1. 事故分級與回應

#### 事故嚴重度分級
| 等級 | 名稱 | 影響範圍 | 回應時限 | 升級路徑 |
|------|------|----------|----------|----------|
| **P0** | 重大事故 | 全平台服務中斷，影響所有用戶 | 15分鐘內 | 直接聯繫技術主管 |
| **P1** | 嚴重事故 | 核心功能不可用，影響多數用戶 | 30分鐘內 | 通知技術團隊負責人 |
| **P2** | 一般事故 | 部分功能異常，影響特定用戶群 | 2小時內 | 由值班工程師處理 |
| **P3** | 輕微問題 | 非核心功能問題，影響個別用戶 | 8小時內 | 一般技術支援處理 |

#### 緊急聯絡清單
- **技術主管**: 張大明 (0912-345-678) / tech-lead@gemin-platform.com
- **系統管理員**: 李曉華 (0933-456-789) / sysadmin@gemin-platform.com
- **值班工程師**: 輪值表見內部公告板
- **客服主管**: 陳美麗 (0955-666-777) / support-lead@gemin-platform.com

### 2. 事故處理流程

#### 第一步：問題確認
1. **收集資訊**:
   - 問題發生時間
   - 影響範圍（用戶數、功能模組）
   - 錯誤訊息或症狀描述
   - 用戶操作步驟重現

2. **初步診斷**:
   - 檢查系統監控儀表板
   - 驗證服務健康狀態
   - 檢查最近系統變更
   - 查看錯誤日誌

#### 第二步：緊急應變
1. **服務恢復優先**:
   - 執行預設恢復程序
   - 啟動備用服務（如可用）
   - 實施流量降級或限流

2. **影響控制**:
   - 更新系統狀態頁面
   - 通知受影響用戶
   - 暫停相關功能（如需要）

#### 第三步：根本原因分析
1. **問題調查**:
   - 分析日誌檔案
   - 追蹤錯誤堆疊
   - 重現問題場景
   - 識別根本原因

2. **解決方案實施**:
   - 修復程式碼錯誤
   - 調整系統配置
   - 優化資源分配
   - 更新依賴套件

#### 第四步：恢復與驗證
1. **服務恢復**:
   - 部署修復方案
   - 逐步恢復服務
   - 監控恢復情況

2. **功能驗證**:
   - 測試核心功能
   - 驗證數據完整性
   - 確認用戶體驗正常

#### 第五步：事後檢討
1. **問題回顧**:
   - 撰寫事故報告
   - 分析根本原因
   - 評估處理過程

2. **改進措施**:
   - 制定預防措施
   - 更新操作手冊
   - 改進監控警報
   - 安排團隊培訓

## 🔧 常見問題與解決方案

### 1. 用戶登入問題

#### 問題：用戶無法登入
**症狀**:
- 輸入正確帳號密碼仍無法登入
- 登入頁面無反應或顯示錯誤
- 收到「帳號不存在」或「密碼錯誤」訊息

**可能原因**:
1. 帳號被鎖定或停用
2. 密碼輸入錯誤次數過多
3. 瀏覽器快取或 Cookie 問題
4. 網路連線異常
5. 伺服器認證服務異常

**解決步驟**:
1. **用戶自助解決**:
   - 清除瀏覽器快取和 Cookie
   - 嘗試使用「忘記密碼」功能重設
   - 更換瀏覽器或裝置嘗試登入
   - 檢查網路連線狀態

2. **客服協助**:
   - 驗證用戶身份
   - 檢查帳號狀態
   - 重置用戶密碼
   - 解除帳號鎖定（如適用）

3. **技術排查**:
   ```bash
   # 檢查認證服務狀態
   curl -I https://api.gemin-platform.com/api/health
   
   # 檢查資料庫連線
   docker-compose -f docker-compose.production.yml exec postgres \
     psql -U gemin -d gemin -c "SELECT COUNT(*) FROM _auth;"
   
   # 檢查日誌錯誤
   tail -100 backend/pb_data/logs/error.log | grep -i "auth\|login"
   ```

#### 問題：雙重驗證失敗
**症狀**:
- 無法接收驗證碼簡訊
- 驗證碼輸入正確但仍驗證失敗
- 驗證碼過期時間異常

**解決步驟**:
1. **檢查簡訊服務**:
   ```bash
   # 檢查簡訊服務狀態
   systemctl status sms-gateway
   
   # 檢查簡訊發送佇列
   redis-cli LLEN sms_queue
   
   # 測試簡訊發送
   curl -X POST https://api.gemin-platform.com/api/test-sms \
     -H "Content-Type: application/json" \
     -d '{"phone": "0912345678", "message": "Test SMS"}'
   ```

2. **替代驗證方式**:
   - 改用 Email 驗證碼
   - 使用備用驗證器應用程式
   - 暫時關閉雙重驗證（需安全評估）

### 2. 交易處理問題

#### 問題：付款失敗
**症狀**:
- 付款頁面顯示錯誤訊息
- 信用卡交易被拒絕
- 支付閘道無回應
- 付款成功但訂單狀態未更新

**可能原因**:
1. 支付閘道服務異常
2. 信用卡資訊錯誤或額度不足
3. 防詐騙系統攔截
4. 系統資料同步延遲

**解決步驟**:
1. **立即檢查**:
   ```bash
   # 檢查支付服務健康狀態
   curl -I https://payment.gemin-platform.com/health
   
   # 檢查最近付款錯誤
   tail -50 backend/pb_data/logs/payment.log | grep -E "error|fail|decline"
   
   # 檢查訂單狀態同步
   docker-compose -f docker-compose.production.yml exec postgres \
     psql -U gemin -d gemin -c "SELECT order_id, payment_status, updated FROM orders WHERE payment_status = 'pending' AND updated < NOW() - INTERVAL '10 minutes';"
   ```

2. **用戶協助**:
   - 建議更換付款方式
   - 確認信用卡資訊正確性
   - 聯繫發卡銀行確認交易限制
   - 稍後重試付款

3. **支付閘道問題處理**:
   - 檢查支付合作夥伴狀態頁面
   - 驗證 API 金鑰和設定
   - 測試支付閘道連線
   - 啟用備用支付閘道（如配置）

#### 問題：訂單狀態異常
**症狀**:
- 訂單卡在「處理中」狀態
- 訂單狀態與實際情況不符
- 重複訂單或遺失訂單

**解決步驟**:
1. **訂單狀態檢查**:
   ```bash
   # 查詢異常訂單
   docker-compose -f docker-compose.production.yml exec postgres \
     psql -U gemin -d gemin -c "
     SELECT 
       order_id, 
       status, 
       created, 
       updated,
       EXTRACT(EPOCH FROM (NOW() - updated)) as stale_seconds
     FROM orders 
     WHERE status IN ('processing', 'pending') 
       AND updated < NOW() - INTERVAL '30 minutes'
     ORDER BY updated ASC
     LIMIT 20;"
   ```

2. **手動狀態修正**:
   - 確認訂單實際狀態（聯絡團購主）
   - 根據實際情況更新訂單狀態
   - 記錄狀態修正原因與操作者
   - 通知相關用戶狀態更新

### 3. 系統效能問題

#### 問題：網頁載入緩慢
**症狀**:
- 頁面載入時間超過 5 秒
- 圖片或資源載入失敗
- 操作回應延遲

**可能原因**:
1. 伺服器資源不足（CPU、記憶體）
2. 資料庫查詢效能下降
3. 網路頻寬限制
4. 前端資源未優化

**解決步驟**:
1. **資源監控**:
   ```bash
   # 檢查系統資源
   top -bn1 | head -20
   free -h
   df -h
   
   # 檢查網路連線
   netstat -an | grep :80 | wc -l
   netstat -an | grep :443 | wc -l
   
   # 檢查資料庫連線數
   docker-compose -f docker-compose.production.yml exec postgres \
     psql -U gemin -d gemin -c "SELECT COUNT(*) FROM pg_stat_activity WHERE state = 'active';"
   ```

2. **效能優化措施**:
   - 增加伺服器資源（垂直擴展）
   - 優化資料庫查詢（建立索引）
   - 啟用快取機制
   - 壓縮前端資源

3. **立即緩解**:
   - 重啟效能瓶頸服務
   - 暫時停用非核心功能
   - 實施流量限制

#### 問題：API 回應緩慢
**症狀**:
- API 回應時間 > 500ms
- API 錯誤率上升
- 用戶端請求超時

**排查指令**:
```bash
# 檢查 API 服務狀態
docker-compose -f docker-compose.production.yml ps

# 監控 API 回應時間
tail -100 backend/nginx_logs/access.log | awk '{print $(NF-1)}' | sort -n | tail -10

# 檢查慢速查詢
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT query, total_time, calls FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;"
```

### 4. 資料相關問題

#### 問題：資料不一致
**症狀**:
- 用戶看到的資料與實際不符
- 報表數據計算錯誤
- 關聯資料遺失或不正確

**解決步驟**:
1. **資料驗證**:
   ```bash
   # 檢查資料完整性
   docker-compose -f docker-compose.production.yml exec postgres \
     psql -U gemin -d gemin -c "
     -- 檢查訂單與付款記錄一致性
     SELECT 
       o.order_id,
       o.payment_status,
       p.status as payment_record_status
     FROM orders o
     LEFT JOIN payments p ON o.order_id = p.order_id
     WHERE o.payment_status != p.status
       AND o.payment_status != 'pending'
     LIMIT 10;"
   ```

2. **資料修復**:
   - 確認正確的資料狀態
   - 執行資料修復腳本（需備份）
   - 驗證修復結果
   - 記錄修復操作

#### 問題：資料遺失
**症狀**:
- 用戶資料突然消失
- 交易記錄不完整
- 上傳檔案遺失

**緊急處理**:
1. **立即停止寫入**（如可能）
2. **從備份恢復**:
   ```bash
   # 確定最近的有效備份
   ls -lt backend/backups/ | head -5
   
   # 恢復資料庫備份
   BACKUP_FILE="backend/backups/2026-02-19/postgres_backup.dump"
   docker-compose -f docker-compose.production.yml exec postgres \
     pg_restore -U gemin -d gemin -c $BACKUP_FILE
   ```

3. **資料復原後**:
   - 驗證資料完整性
   - 分析資料遺失原因
   - 加強備份與監控
   - 更新災難恢復計劃

### 5. 行動應用程式問題

#### 問題：App 閃退或無法開啟
**症狀**:
- App 啟動時立即關閉
- 特定功能頁面閃退
- 更新後出現問題

**解決步驟**:
1. **收集資訊**:
   - App 版本號
   - 作業系統版本
   - 裝置型號
   - 錯誤發生時的畫面或操作

2. **排查方向**:
   - 檢查 Firebase Crashlytics 報告
   - 確認 API 相容性
   - 驗證裝置儲存空間
   - 檢查網路權限設定

3. **用戶解決方案**:
   - 重新啟動 App
   - 重新啟動裝置
   - 清除 App 快取
   - 重新安裝 App

#### 問題：推播通知失效
**症狀**:
- 用戶未收到訂單狀態通知
- 促銷活動通知未送達
- 通知設定無效

**排查指令**:
```bash
# 檢查推播服務狀態
systemctl status firebase-push

# 檢查推播佇列
redis-cli LLEN push_notification_queue

# 測試推播發送
curl -X POST https://api.gemin-platform.com/api/test-push \
  -H "Content-Type: application/json" \
  -d '{"user_id": "test_user", "title": "Test", "body": "Test notification"}'
```

## 📝 錯誤代碼參考

### 1. HTTP 狀態碼

#### 4xx 用戶端錯誤
- **400 Bad Request**: 請求格式錯誤，檢查請求參數
- **401 Unauthorized**: 未授權，檢查認證資訊
- **403 Forbidden**: 權限不足，檢查用戶角色
- **404 Not Found**: 資源不存在，檢查資源路徑
- **429 Too Many Requests**: 請求過於頻繁，稍後重試

#### 5xx 伺服器錯誤
- **500 Internal Server Error**: 伺服器內部錯誤，檢查伺服器日誌
- **502 Bad Gateway**: 上游服務異常，檢查後端服務
- **503 Service Unavailable**: 服務暫時不可用，檢查服務狀態
- **504 Gateway Timeout**: 請求超時，檢查網路連線和服務效能

### 2. 平台自訂錯誤碼

#### 認證相關 (AUTH_xxx)
- **AUTH_001**: 帳號不存在
- **AUTH_002**: 密碼錯誤
- **AUTH_003**: 帳號已鎖定
- **AUTH_004**: 驗證碼錯誤
- **AUTH_005**: 會話過期

#### 交易相關 (TRX_xxx)
- **TRX_001**: 付款失敗
- **TRX_002**: 庫存不足
- **TRX_003**: 訂單狀態異常
- **TRX_004**: 退款處理失敗
- **TRX_005**: 金額計算錯誤

#### 資料相關 (DATA_xxx)
- **DATA_001**: 資料驗證失敗
- **DATA_002**: 重複資料
- **DATA_003**: 資料不存在
- **DATA_004**: 資料格式錯誤
- **DATA_005**: 資料關聯異常

## 🔍 診斷工具與指令

### 1. 系統狀態檢查

#### 基礎健康檢查
```bash
# 檢查所有服務狀態
cd /opt/gemin-platform/backend
docker-compose -f docker-compose.production.yml ps

# 檢查系統資源使用
top -bn1 | head -20
free -h
df -h

# 檢查網路連線
ss -tuln | grep -E ":80|:443"
netstat -an | grep ESTABLISHED | wc -l
```

#### 服務詳細檢查
```bash
# 檢查 Nginx 狀態
systemctl status nginx
nginx -t

# 檢查 PostgreSQL 狀態
docker-compose -f docker-compose.production.yml exec postgres \
  pg_isready -U gemin

# 檢查 Redis 狀態
docker-compose -f docker-compose.production.yml exec redis \
  redis-cli ping
```

### 2. 日誌分析工具

#### 即時日誌監控
```bash
# 監控錯誤日誌
tail -f backend/nginx_logs/error.log | grep -E "error|fail|critical"

# 監控應用程式日誌
tail -f backend/pb_data/logs/app.log

# 監控資料庫慢查詢
tail -f backend/pg_log/postgresql.log | grep "duration"
```

#### 日誌搜尋與分析
```bash
# 搜尋特定錯誤
grep -r "Payment failed" backend/pb_data/logs/

# 分析錯誤頻率
cat backend/nginx_logs/error.log | grep "500" | awk '{print $4}' | cut -d: -f1 | uniq -c

# 時間範圍搜尋
find backend/pb_data/logs -name "*.log" -exec grep -l "2026-02-20" {} \;
```

### 3. 效能測試工具

#### API 回應時間測試
```bash
# 測試 API 回應時間
curl -w "\n時間統計:\n時間建立連線: %{time_connect}\n時間開始傳輸: %{time_starttransfer}\n時間總計: %{time_total}\n" \
  -o /dev/null -s https://api.gemin-platform.com/api/health

# 壓力測試 (使用 ab)
ab -n 1000 -c 10 https://api.gemin-platform.com/api/products
```

#### 資料庫效能測試
```bash
# 檢查資料庫連線效能
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "EXPLAIN ANALYZE SELECT * FROM products LIMIT 100;"

# 檢查索引使用
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT schemaname, tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'gemin_platform';"
```

## 📞 支援與升級流程

### 1. 問題回報格式

#### 技術問題回報
```markdown
**問題標題**: [簡要描述問題]

**環境資訊**:
- 平台版本: 
- 作業系統:
- 瀏覽器/App 版本:
- 發生時間:

**問題描述**:
[詳細描述問題現象]

**重現步驟**:
1. 
2. 
3. 

**預期結果**:
[期望的正常行為]

**實際結果**:
[實際發生的異常行為]

**相關資料**:
- 錯誤訊息:
- 錯誤截圖:
- 相關日誌:
```

#### 緊急問題回報
- **電話**: 立即撥打緊急聯絡電話
- **群組**: 在技術群組標記 @oncall
- **狀態頁面**: 更新系統狀態頁面
- **後續報告**: 提供書面問題報告

### 2. 知識庫與文件

#### 內部知識庫
- **故障排除知識庫**: Confluence 文件庫
- **解決方案資料庫**: 過往問題解決記錄
- **最佳實踐指南**: 系統操作最佳實踐
- **培訓材料**: 團隊培訓與知識分享

#### 文件更新流程
1. **問題解決後**: 更新相關文件
2. **新增解決方案**: 添加到知識庫
3. **團隊分享**: 在團隊會議中分享
4. **定期審查**: 每季度審查故障排除指南

### 3. 持續改進

#### 問題趨勢分析
- **每月分析**: 分析常見問題類型
- **根本原因分析**: 識別系統性問題
- **預防措施**: 制定預防性改進
- **監控優化**: 加強問題檢測能力

#### 團隊能力提升
- **定期培訓**: 技術與產品知識培訓
- **模擬演練**: 定期故障處理演練
- **經驗分享**: 成功案例與教訓分享
- **技能認證**: 技術能力認證與考核

---

**最後更新**: 2026-02-20  
**文件版本**: 1.0.0  
**適用對象**: 技術支援團隊、系統管理員、值班工程師

**重要提醒**: 所有故障處理操作應記錄在工單系統中，重大問題處理後需撰寫事後分析報告。