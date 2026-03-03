# B2BC 平台安全配置指南

## 概述
本文件提供 B2BC 平台生產環境的安全配置指南，涵蓋網路安全、應用安全、資料安全等層面。

## 安全架構原則

### 1. 深度防禦 (Defense in Depth)
- 多層次安全防護
- 最小權限原則
- 安全預設設定

### 2. 零信任架構 (Zero Trust)
- 永不信任，始終驗證
- 最小權限存取
- 持續監控與驗證

## 網路安全配置

### 防火牆規則
```bash
# 只開放必要端口
# 入站規則
- 允許: HTTPS (443) - 網頁存取
- 允許: SSH (22) - 管理存取 (限制來源 IP)
- 拒絕: 其他所有端口

# 出站規則
- 允許: DNS (53) - 域名解析
- 允許: HTTP/HTTPS (80/443) - 外部服務存取
- 允許: SMTP (587) - 郵件發送
- 限制: 其他出站連線
```

### 網路隔離
```yaml
# Docker 網路配置
networks:
  b2bc-frontend:
    driver: bridge
    internal: false  # 對外開放
    
  b2bc-backend:
    driver: bridge
    internal: true   # 內部網路，不對外開放
    
  b2bc-database:
    driver: bridge
    internal: true   # 資料庫專用網路
```

## 應用安全配置

### API 安全
```typescript
// NestJS 安全配置
@Module({
  imports: [
    // 速率限制
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1分鐘
        limit: 100, // 最大請求數
      },
    ]),
    
    // Helmet 安全標頭
    HelmetModule.forRoot(),
    
    // CORS 設定
    CorsModule.forRoot({
      origin: process.env.CORS_ORIGINS?.split(',') || [],
      credentials: true,
    }),
  ],
})
```

### JWT 安全配置
```env
# 環境變數
JWT_SECRET=<使用強密碼生成器產生，至少32字元>
JWT_EXPIRES_IN=24h
JWT_REFRESH_SECRET=<不同的強密碼>
JWT_REFRESH_EXPIRES_IN=7d

# 建議使用環境變數管理
# 不要將密碼寫在程式碼中
```

### 輸入驗證
```typescript
// DTO 驗證
export class RegisterDto {
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: '密碼必須包含大小寫字母和數字',
  })
  password: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name: string;

  @IsPhoneNumber('TW')
  phone: string;
}
```

### SQL 注入防護
```typescript
// TypeORM 安全查詢
// 使用參數化查詢，避免 SQL 注入
const user = await userRepository.findOne({
  where: {
    email: userEmail, // 自動參數化
    status: 'active',
  },
});

// 避免使用原生 SQL，如必須使用則要嚴格驗證輸入
```

## 資料安全

### 資料庫安全
```sql
-- 建立專用使用者，限制權限
CREATE USER b2bc_app_user WITH PASSWORD '<secure_password>';
GRANT CONNECT ON DATABASE b2bc_prod TO b2bc_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO b2bc_app_user;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO b2bc_app_user;

-- 移除預設使用者權限
REVOKE ALL ON DATABASE b2bc_prod FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;

-- 啟用 SSL 連線
ALTER SYSTEM SET ssl = on;
ALTER SYSTEM SET ssl_cert_file = '/path/to/server.crt';
ALTER SYSTEM SET ssl_key_file = '/path/to/server.key';
```

### 敏感資料加密
```typescript
// 使用加密函式庫處理敏感資料
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

// 密碼雜湊
const saltRounds = 12;
const hashedPassword = await bcrypt.hash(password, saltRounds);

// 對稱加密 (用於加密敏感資料)
const algorithm = 'aes-256-gcm';
const key = crypto.randomBytes(32);
const iv = crypto.randomBytes(16);

const cipher = crypto.createCipheriv(algorithm, key, iv);
let encrypted = cipher.update(sensitiveData, 'utf8', 'hex');
encrypted += cipher.final('hex');
const authTag = cipher.getAuthTag();
```

### 日誌安全
```typescript
// 避免記錄敏感資訊
const safeLogData = {
  userId: user.id,
  action: 'login',
  timestamp: new Date().toISOString(),
  // 不要記錄密碼、token 等敏感資訊
  // ip: request.ip (可記錄，但要注意隱私)
};

logger.info('使用者登入', safeLogData);
```

## 檔案上傳安全

### 檔案驗證
```typescript
// 檔案上傳驗證中間件
@Injectable()
export class FileValidationPipe implements PipeTransform {
  async transform(file: Express.Multer.File) {
    // 檢查檔案類型
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('不支援的檔案類型');
    }

    // 檢查檔案大小 (最大 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new BadRequestException('檔案大小超過限制');
    }

    // 檢查檔案內容 (防止惡意檔案)
    const fileBuffer = file.buffer;
    const fileType = await fileTypeFromBuffer(fileBuffer);
    if (!fileType || !allowedMimeTypes.includes(fileType.mime)) {
      throw new BadRequestException('檔案內容與類型不符');
    }

    return file;
  }
}
```

### 安全儲存
```typescript
// 使用物件儲存服務，避免直接檔案系統存取
// 設定適當的存取權限
const s3Config = {
  endpoint: process.env.S3_ENDPOINT,
  accessKeyId: process.env.S3_ACCESS_KEY,
  secretAccessKey: process.env.S3_SECRET_KEY,
  s3ForcePathStyle: true,
  signatureVersion: 'v4',
};

// 設定檔案存取政策
const policy = {
  Version: '2012-10-17',
  Statement: [
    {
      Effect: 'Allow',
      Principal: '*',
      Action: 's3:GetObject',
      Resource: `arn:aws:s3:::${bucketName}/*`,
      Condition: {
        IpAddress: {
          'aws:SourceIp': ['203.0.113.0/24'], // 限制存取 IP
        },
      },
    },
  ],
};
```

## 金鑰管理

### 環境變數管理
```bash
# 使用 .env.production 檔案 (加入 .gitignore)
# 不要將敏感資訊提交到版本控制

# 建議使用金鑰管理服務
# - AWS Secrets Manager
# - HashiCorp Vault
# - Azure Key Vault
```

### Docker Secret 管理
```yaml
# docker-compose.prod.yml
services:
  api-server:
    image: b2bc-api:prod
    secrets:
      - db_password
      - jwt_secret
      - redis_password

secrets:
  db_password:
    external: true
  jwt_secret:
    external: true
  redis_password:
    external: true
```

## 監控與審計

### 安全日誌
```typescript
// 記錄安全相關事件
@Injectable()
export class SecurityLogger {
  private readonly logger = new Logger('Security');

  logLoginAttempt(userId: string, success: boolean, ip: string) {
    this.logger.log({
      event: 'login_attempt',
      userId,
      success,
      ip,
      timestamp: new Date().toISOString(),
    });
  }

  logSensitiveAction(userId: string, action: string, details: object) {
    this.logger.log({
      event: 'sensitive_action',
      userId,
      action,
      details,
      timestamp: new Date().toISOString(),
    });
  }
}
```

### 異常偵測
```typescript
// 偵測異常行為
@Injectable()
export class AnomalyDetection {
  private loginAttempts = new Map<string, { count: number; lastAttempt: Date }>();

  checkLoginAttempt(email: string, ip: string): boolean {
    const key = `${email}:${ip}`;
    const now = new Date();
    
    if (!this.loginAttempts.has(key)) {
      this.loginAttempts.set(key, { count: 1, lastAttempt: now });
      return true;
    }

    const attempt = this.loginAttempts.get(key)!;
    const timeDiff = now.getTime() - attempt.lastAttempt.getTime();
    
    // 5分鐘內超過10次嘗試視為異常
    if (timeDiff < 5 * 60 * 1000 && attempt.count >= 10) {
      return false;
    }

    // 重置計數器
    if (timeDiff > 5 * 60 * 1000) {
      attempt.count = 1;
    } else {
      attempt.count++;
    }
    
    attempt.lastAttempt = now;
    return true;
  }
}
```

## 第三方服務安全

### API 金鑰管理
```typescript
// 安全儲存 API 金鑰
@Injectable()
export class ApiKeyService {
  private readonly encryptionKey: Buffer;

  constructor() {
    // 從安全儲存取得加密金鑰
    this.encryptionKey = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
  }

  async encryptApiKey(apiKey: string): Promise<string> {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    
    let encrypted = cipher.update(apiKey, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag();
    
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }

  async decryptApiKey(encryptedData: string): Promise<string> {
    const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.encryptionKey, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
```

### OAuth 整合安全
```typescript
// 安全處理 OAuth 回調
@Controller('auth')
export class AuthController {
  @Get('oauth/callback')
  async oauthCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    // 驗證 state 參數，防止 CSRF
    if (!this.validateState(state)) {
      throw new UnauthorizedException('Invalid state parameter');
    }

    // 交換 token
    const tokenResponse = await this.exchangeCodeForToken(code);
    
    // 取得使用者資訊
    const userInfo = await this.getUserInfo(tokenResponse.access_token);
    
    // 建立或更新本地使用者
    const user = await this.findOrCreateUser(userInfo);
    
    // 建立 JWT
    const jwt = await this.authService.login(user);
    
    // 安全重定向
    res.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${jwt.access_token}`);
  }
}
```

## 安全測試與掃描

### 自動化安全測試
```yaml
# GitHub Actions 安全掃描
name: Security Scan

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  security-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Run Snyk Security Scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high
      
      - name: Run OWASP Dependency Check
        uses: dependency-check/Dependency-Check_Action@main
        with:
          project: 'B2BC Platform'
          path: '.'
          format: 'HTML'
          out: 'reports'
      
      - name: Run Semgrep SAST
        uses: returntocorp/semgrep-action@v1
        with:
          config: p/security-audit
```

### 滲透測試檢查清單
```markdown
## 滲透測試項目

### 1. 認證與授權測試
- [ ] 密碼政策強制
- [ ] 帳號鎖定機制
- [ ] 會話管理安全
- [ ] 權限提升測試

### 2. 輸入驗證測試
- [ ] SQL 注入測試
- [ ] XSS 跨站腳本測試
- [ ] CSRF 跨站請求偽造測試
- [ ] 檔案上傳漏洞測試

### 3. 配置安全測試
- [ ] 預設憑證測試
- [ ] 目錄遍歷測試
- [ ] 錯誤訊息資訊洩漏
- [ ] HTTP 安全標頭檢查

### 4. 業務邏輯測試
- [ ] 價格操縱測試
- [ ] 庫存操縱測試
- [ ] 訂單狀態操縱
- [ ] 優惠券濫用測試
```

## 緊急應變程序

### 安全事件處理流程
```markdown
## 安全事件應變程序

### 階段 1: 偵測與確認
1. 監控系統告警
2. 確認事件真偽
3. 評估影響範圍

### 階段 2: 控制與隔離
1. 隔離受影響系統
2. 阻止攻擊持續
3. 保存證據資料

### 階段 3: 根除與恢復
1. 修復安全漏洞
2. 清除惡意程式
3. 恢復正常服務

### 階段 4: 事後檢討
1. 根本原因分析
2. 改善措施制定
3. 文件更新與訓練
```

### 聯絡清單
```yaml
# 安全事件聯絡清單
security_team:
  primary:
    name: "安全負責人"
    phone: "+886-912345678"
    email: "security@b2bc-platform.com"
  
  secondary:
    name: "技術負責人"
    phone: "+886-987654321"
    email: "tech@b2bc-platform.com"

external_contacts:
  cert_tw:
    name: "TW-CERT"
    phone: "+886-2-27339922"
    website: "https://www.cert.org.tw"
  
  isac:
    name: "ISAC"
    website: "https://www.isac.org.tw"
```

## 合規性要求

### GDPR 合規
```typescript
// 使用者資料處理合規
@Injectable()
export class GdprComplianceService {
  // 資料存取權
  async getUserData(userId: string): Promise<UserData> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    const orders = await this.orderRepository.find({ where: { userId } });
    
    return {
      personalInfo: user,
      orders,
      // 其他相關資料
    };
  }

  // 資料刪除權 (Right to be Forgotten)
  async deleteUserData(userId: string): Promise<void> {
    // 匿名化處理，而非完全刪除（保留業務必要記錄）
    await this.userRepository.update(userId, {
      email: `deleted_${userId}@deleted.com`,
      phone: null,
      name: '已刪除使用者',
      status: 'deleted',
    });
    
    // 記錄刪除操作
    await this.auditLogService.logDataDeletion(userId);
  }

  // 資料可攜權
  async exportUserData(userId: string): Promise<string> {
    const userData = await this.getUserData(userId);
    return JSON.stringify(userData, null, 2);
  }
}
```

### PCI DSS 合規 (如果處理付款)
```typescript
// 付款資料處理
@Injectable()
export class PaymentService {
  // 使用 PCI DSS 合規的付款閘道
  // 不要自行儲存信用卡資料
  
  async processPayment(orderId: string, paymentMethod: PaymentMethod) {
    // 使用第三方付款服務
    const paymentResult = await this.paymentGateway.charge({
      amount: order.totalAmount,
      currency: 'TWD',
      paymentMethod,
    });
    
    // 只儲存 token，不儲存敏感資料
    await this.paymentRecordRepository.save({
      orderId,
      transactionId: paymentResult.transactionId,
      status: paymentResult.status,
      // 不儲存信用卡號等敏感資訊
    });
  }
}
```

## 安全訓練與意識

### 開發人員安全訓練
```markdown
## 安全開發訓練大綱

### 1. 安全程式設計
- 輸入驗證與輸出編碼
- 安全錯誤處理
- 安全日誌記錄

### 2. 常見漏洞與防護
- OWASP Top 10
- 安全設計模式
- 程式碼審查重點

### 3. 工具與流程
- 安全測試工具使用
- CI/CD 安全整合
- 漏洞管理流程
```

### 營運團隊安全訓練
```markdown
## 營運安全訓練大綱

### 1. 系統安全
- 存取控制管理
- 監控告警處理
- 備份與恢復程序

### 2. 事件應變
- 安全事件識別
- 應變程序執行
- 通報與溝通

### 3. 合規要求
- 資料保護法規
- 安全政策遵循
- 稽核準備
```

## 定期安全檢查

### 每月安全檢查
```bash
# 安全檢查指令碼
#!/bin/bash

echo "=== 每月安全檢查 ==="

# 1. 系統更新檢查
echo "檢查系統更新..."
apt list --upgradable

# 2. 安全日誌檢查
echo "檢查安全日誌..."
grep -i "fail\|error\|warning" /var/log/auth.log | tail -20

# 3. 檔案完整性檢查
echo "檢查重要檔案完整性..."
find /etc -name "*.conf" -exec md5sum {} \; > /tmp/file_checksums.txt

# 4. 網路連線檢查
echo "檢查異常網路連線..."
netstat -tulpn | grep -v "127.0.0.1"

echo "安全檢查完成"
```

### 每季安全審計
```markdown
## 季度安全審計項目

### 技術審計
- [ ] 系統漏洞掃描
- [ ] 程式碼安全審查
- [ ] 設定檔安全檢查

### 流程審計
- [ ] 存取控制審查
- [ ] 變更管理審查
- [ ] 備份恢復測試

### 合規審計
- [ ] 政策遵循檢查
- [ ] 日誌保留檢查
- [ ] 訓練記錄檢查
```

---

## 附錄

### A. 安全工具推薦
1. **靜態應用程式安全測試 (SAST)**
   - SonarQube
   - Semgrep
   - Checkmarx

2. **動態應用程式安全測試 (DAST)**
   - OWASP ZAP
   - Burp Suite
   - Nessus

3. **相依性掃描**
   - Snyk
   - OWASP Dependency Check
   - GitHub Dependabot

4. **基礎設施掃描**
   - Trivy
   - Clair
   - Anchore

### B. 安全資源
1. **標準與框架**
   - OWASP Top 10
   - NIST Cybersecurity Framework
   - ISO 27001

2. **學習資源**
   - OWASP Cheat Sheet Series
   - SANS Security Training
   - MITRE ATT&CK Framework

3. **社群與支援**
   - OWASP 台灣分會
   - HITCON 社群
   - TW-CERT

### C. 安全檢查清單模板
```yaml
security_checklist:
  new_feature:
    - input_validation: true
    - output_encoding: true
    - authentication: true
    - authorization: true
    - error_handling: true
    - logging: true
    - data_protection: true
  
  deployment:
    - environment_variables: true
    - secrets_management: true
    - firewall_rules: true
    - ssl_certificates: true
    - backup_configuration: true
    - monitoring_alerts: true
```

---

**文件版本**: v1.0  
**建立日期**: 2026-03-01  
**更新日期**: 2026-03-01  
**機密等級**: 內部使用  
**負責人**: OpenCode AI Assistant