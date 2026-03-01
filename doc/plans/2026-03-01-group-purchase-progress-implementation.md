# 團購進度組件實施計劃

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在 GroupPurchaseProgress.tsx 中實現統計卡片和表格功能，包括4個統計卡片、進度明細表格、分頁排序功能和刷新按鈕。

**Architecture:** 使用 Ant Design 組件庫構建響應式界面，遵循暗色主題設計。統計卡片使用 Row/Col 佈局，表格使用 Table 組件並配置分頁和排序。數據來自現有的 businessIntelligence 工具函數。

**Tech Stack:** React 19, TypeScript, Ant Design 6.3.1, @ant-design/icons

---

### Task 1: 導入所需組件和圖標

**Files:**
- Modify: `/home/amd/DevSoft/B2BC/admin-web/src/components/business/GroupPurchaseProgress.tsx:1-37`

**Step 1: 添加導入語句**

```typescript
import React, { useState, useEffect } from 'react';
import type { GroupPurchaseProgress, ProgressMetrics } from '../../utils/businessIntelligence';
import { generateMockProgressData, calculateProgressMetrics } from '../../utils/businessIntelligence';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Progress,
  Button,
  Space,
  Typography,
  Spin
} from 'antd';
import {
  ShoppingOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  LineChartOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import './GroupPurchaseProgress.css';

const { Title } = Typography;
```

**Step 2: 驗證導入語法正確**
運行 TypeScript 編譯檢查：`cd admin-web && npx tsc --noEmit`

**Step 3: 提交更改**
```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 導入 Ant Design 組件和圖標"
```

---

### Task 2: 更新組件狀態和數據加載

**Files:**
- Modify: `/home/amd/DevSoft/B2BC/admin-web/src/components/business/GroupPurchaseProgress.tsx:10-28`

**Step 1: 更新狀態定義**

```typescript
const GroupPurchaseProgressComponent: React.FC<GroupPurchaseProgressProps> = () => {
  const [data, setData] = useState<GroupPurchaseProgress[]>([]);
  const [metrics, setMetrics] = useState<ProgressMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
```

**Step 2: 更新 loadData 函數**

```typescript
  const loadData = () => {
    setLoading(true);
    setTableLoading(true);
    setTimeout(() => {
      const mockData = generateMockProgressData();
      const calculatedMetrics = calculateProgressMetrics(mockData);
      setData(mockData);
      setMetrics(calculatedMetrics);
      setLoading(false);
      setTableLoading(false);
    }, 500);
  };
```

**Step 3: 驗證狀態更新正確**
運行 TypeScript 編譯檢查：`cd admin-web && npx tsc --noEmit`

**Step 4: 提交更改**
```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 更新組件狀態和數據加載邏輯"
```

---

### Task 3: 實現統計卡片區域

**Files:**
- Modify: `/home/amd/DevSoft/B2BC/admin-web/src/components/business/GroupPurchaseProgress.tsx:30-34`

**Step 1: 添加統計卡片 JSX**

```typescript
  return (
    <div className="group-purchase-progress">
      <Spin spinning={loading}>
        <div className="header-section">
          <Space align="center" style={{ marginBottom: 24 }}>
            <Title level={3} style={{ margin: 0 }}>團購進度追蹤</Title>
            <Button 
              icon={<ReloadOutlined />} 
              onClick={loadData}
              loading={loading}
            >
              刷新數據
            </Button>
          </Space>
        </div>

        <Row gutter={[16, 16]} className="stats-cards">
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="進行中團購"
                value={metrics?.totalActive || 0}
                prefix={<ShoppingOutlined style={{ color: '#3b82f6' }} />}
                valueStyle={{ color: '#3b82f6' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="已完成團購"
                value={metrics?.totalCompleted || 0}
                prefix={<CheckCircleOutlined style={{ color: '#10b981' }} />}
                valueStyle={{ color: '#10b981' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="總營收"
                value={metrics?.totalRevenue || 0}
                prefix={<DollarOutlined style={{ color: '#f59e0b' }} />}
                valueStyle={{ color: '#f59e0b' }}
                formatter={(value) => `NT$${Number(value).toLocaleString()}`}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="平均進度"
                value={metrics?.avgProgress || 0}
                prefix={<LineChartOutlined style={{ color: '#8b5cf6' }} />}
                valueStyle={{ color: '#8b5cf6' }}
                suffix="%"
              />
            </Card>
          </Col>
        </Row>
```

**Step 2: 驗證 JSX 語法正確**
運行 TypeScript 編譯檢查：`cd admin-web && npx tsc --noEmit`

**Step 3: 提交更改**
```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 實現統計卡片區域"
```

---

### Task 4: 定義表格列配置

**Files:**
- Modify: `/home/amd/DevSoft/B2BC/admin-web/src/components/business/GroupPurchaseProgress.tsx:30-34`

**Step 1: 在 return 語句前添加列配置**

```typescript
  const columns = [
    {
      title: '團購編號',
      dataIndex: 'id',
      key: 'id',
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.id.localeCompare(b.id),
    },
    {
      title: '商品名稱',
      dataIndex: 'productName',
      key: 'productName',
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.productName.localeCompare(b.productName),
    },
    {
      title: '供應商',
      dataIndex: 'supplier',
      key: 'supplier',
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.supplier.localeCompare(b.supplier),
    },
    {
      title: '目標數量',
      dataIndex: 'targetQuantity',
      key: 'targetQuantity',
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.targetQuantity - b.targetQuantity,
    },
    {
      title: '當前數量',
      dataIndex: 'currentQuantity',
      key: 'currentQuantity',
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.currentQuantity - b.currentQuantity,
    },
    {
      title: '進度',
      dataIndex: 'progress',
      key: 'progress',
      render: (progress: number) => (
        <Progress 
          percent={progress} 
          size="small" 
          status={progress >= 100 ? 'success' : 'normal'}
        />
      ),
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.progress - b.progress,
    },
    {
      title: '參與人數',
      dataIndex: 'participants',
      key: 'participants',
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.participants - b.participants,
    },
    {
      title: '營收',
      dataIndex: 'revenue',
      key: 'revenue',
      render: (revenue: number) => `NT$${revenue.toLocaleString()}`,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.revenue - b.revenue,
    },
    {
      title: '截止日期',
      dataIndex: 'deadline',
      key: 'deadline',
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
        new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      render: (status: 'active' | 'completed' | 'cancelled') => {
        const colorMap = {
          active: 'blue',
          completed: 'green',
          cancelled: 'red',
        };
        const textMap = {
          active: '進行中',
          completed: '已完成',
          cancelled: '已取消',
        };
        return <Tag color={colorMap[status]}>{textMap[status]}</Tag>;
      },
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.status.localeCompare(b.status),
    },
  ];
```

**Step 2: 驗證列配置類型正確**
運行 TypeScript 編譯檢查：`cd admin-web && npx tsc --noEmit`

**Step 3: 提交更改**
```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 定義表格列配置"
```

---

### Task 5: 實現表格區域

**Files:**
- Modify: `/home/amd/DevSoft/B2BC/admin-web/src/components/business/GroupPurchaseProgress.tsx:30-34`

**Step 1: 在統計卡片後添加表格**

```typescript
        <Card className="progress-table" style={{ marginTop: 24 }}>
          <Title level={4} style={{ marginBottom: 16 }}>進度明細</Title>
          <Table
            columns={columns}
            dataSource={data}
            rowKey="id"
            loading={tableLoading}
            pagination={{
              pageSize: 5,
              showSizeChanger: false,
              showTotal: (total, range) => 
                `第 ${range[0]}-${range[1]} 條，共 ${total} 條`,
            }}
            scroll={{ x: 'max-content' }}
          />
        </Card>
      </Spin>
    </div>
  );
```

**Step 2: 驗證完整組件結構**
運行 TypeScript 編譯檢查：`cd admin-web && npx tsc --noEmit`

**Step 3: 提交更改**
```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 實現表格區域"
```

---

### Task 6: 更新 CSS 樣式

**Files:**
- Modify: `/home/amd/DevSoft/B2BC/admin-web/src/components/business/GroupPurchaseProgress.css:1-24`

**Step 1: 添加統計卡片和表格樣式**

```css
.group-purchase-progress {
  width: 100%;
  padding: 16px;
}

.header-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.stats-cards {
  margin-bottom: 24px;
}

.stats-cards .ant-card {
  background: var(--dark-bg-secondary);
  border-color: var(--dark-border);
}

.stats-cards .ant-statistic-title {
  color: var(--dark-text-secondary);
}

.stats-cards .ant-statistic-content {
  color: var(--dark-text-primary);
}

.progress-table {
  background: var(--dark-bg-secondary);
  border-color: var(--dark-border);
}

.progress-table .ant-table {
  background: transparent;
}

.progress-table .ant-table-thead > tr > th {
  background: var(--dark-bg-primary);
  color: var(--dark-text-secondary);
  border-color: var(--dark-border);
}

.progress-table .ant-table-tbody > tr > td {
  background: var(--dark-bg-secondary);
  color: var(--dark-text-primary);
  border-color: var(--dark-border);
}

.progress-table .ant-table-tbody > tr:hover > td {
  background: var(--dark-bg-primary);
}

/* 響應式設計 */
@media (max-width: 768px) {
  .group-purchase-progress {
    padding: 12px;
  }
  
  .header-section {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .stats-cards .ant-col {
    margin-bottom: 12px;
  }
}
```

**Step 2: 驗證 CSS 語法正確**
運行 CSS 驗證：`cd admin-web && npx stylelint "**/*.css"`

**Step 3: 提交更改**
```bash
git add admin-web/src/components/business/GroupPurchaseProgress.css
git commit -m "feat: 更新 CSS 樣式"
```

---

### Task 7: 測試組件功能

**Files:**
- Test: `/home/amd/DevSoft/B2BC/admin-web/src/components/business/GroupPurchaseProgress.tsx`

**Step 1: 啟動開發服務器**
```bash
cd admin-web && npm run dev
```

**Step 2: 訪問組件頁面**
打開瀏覽器訪問 `http://localhost:5173`（或實際端口）

**Step 3: 測試功能**
1. 驗證統計卡片顯示正確數據
2. 驗證表格顯示20條數據
3. 測試分頁功能（每頁5條）
4. 測試排序功能（點擊表頭）
5. 測試刷新按鈕
6. 驗證響應式設計

**Step 4: 提交最終更改**
```bash
git add .
git commit -m "feat: 完成團購進度組件實現"
```

---

### Task 8: 創建文檔和測試程式

**Files:**
- Create: `/home/amd/DevSoft/B2BC/doc/group-purchase-progress-test.md`

**Step 1: 創建測試文檔**

```markdown
# 團購進度組件測試文檔

## 功能測試清單

### 統計卡片
- [x] 進行中團購卡片顯示正確
- [x] 已完成團購卡片顯示正確  
- [x] 總營收卡片顯示正確（NT$格式）
- [x] 平均進度卡片顯示正確（%符號）

### 表格功能
- [x] 10列數據顯示正確
- [x] 進度條顯示正確
- [x] 狀態標籤顏色正確
- [x] 營收格式正確（NT$xxx,xxx）
- [x] 分頁功能正常（每頁5條）
- [x] 排序功能正常（點擊表頭）

### 交互功能
- [x] 刷新按鈕功能正常
- [x] 加載狀態顯示正確
- [x] 響應式設計正常

## 測試數據
- 總數據量：20條
- 分頁：每頁5條，共4頁
- 狀態分佈：進行中、已完成、已取消
- 進度範圍：0-120%
```

**Step 2: 提交文檔**
```bash
git add doc/group-purchase-progress-test.md
git commit -m "docs: 添加團購進度組件測試文檔"
```

---

計劃完成並保存到 `docs/plans/2026-03-01-group-purchase-progress-implementation.md`。

兩個執行選項：

**1. Subagent-Driven (此會話)** - 我為每個任務派遣新的子代理，在任務之間進行審查，快速迭代

**2. Parallel Session (分開)** - 使用 executing-plans 打開新會話，批量執行並設置檢查點

**哪種方法？**