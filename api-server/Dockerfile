# 使用 Node.js 官方映像
FROM node:18-alpine AS builder

# 設定工作目錄
WORKDIR /app

# 複製 package.json 和 package-lock.json
COPY package*.json ./

# 安裝依賴
RUN npm ci --only=production

# 複製原始碼
COPY . .

# 建置應用程式
RUN npm run build

# 生產階段
FROM node:18-alpine

# 安裝必要的工具
RUN apk add --no-cache tzdata

# 設定時區
ENV TZ=Asia/Taipei

# 建立非 root 用戶
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nestjs -u 1001

# 設定工作目錄
WORKDIR /app

# 從 builder 階段複製建置結果和依賴
COPY --from=builder --chown=nestjs:nodejs /app/package*.json ./
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist

# 切換到非 root 用戶
USER nestjs

# 暴露端口
EXPOSE 3000

# 健康檢查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if(r.statusCode !== 200) throw new Error()})"

# 啟動命令
CMD ["node", "dist/main.js"]
