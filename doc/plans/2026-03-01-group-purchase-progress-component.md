# 團購進度組件實施計劃

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 創建團購進度追蹤組件，包含統計卡片、進度明細表格和表現最佳團購卡片

**Architecture:** 使用 React 18 + TypeScript + Ant Design 5.x 創建響應式組件，集成 businessIntelligence.ts 中的數據生成和計算函數，實現暗色主題設計

**Tech Stack:** React 18, TypeScript, Ant Design 5.x, CSS3

---

### Task 1: 創建組件文件和目錄

**Files:**
- Create: `admin-web/src/components/business/GroupPurchaseProgress.tsx`
- Create: `admin-web/src/components/business/GroupPurchaseProgress.css`

**Step 1: 創建目錄和文件**

```bash
mkdir -p admin-web/src/components/business
touch admin-web/src/components/business/GroupPurchaseProgress.tsx
touch admin-web/src/components/business/GroupPurchaseProgress.css
```

**Step 2: 驗證文件創建**

```bash
ls -la admin-web/src/components/business/
```

預期：看到兩個新文件

**Step 3: 提交初始文件**

```bash
git add admin-web/src/components/business/
git commit -m "chore: 創建團購進度組件目錄和空文件"
```

---

### Task 2: 創建基礎 React 組件結構

**Files:**
- Modify: `admin-web/src/components/business/GroupPurchaseProgress.tsx`

**Step 1: 創建基礎組件結構**

```typescript
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Button, Statistic, Progress, Tag, Space, Spin } from 'antd';
import { ReloadOutlined, FireOutlined, DollarOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { GroupPurchaseProgress, generateMockProgressData, calculateProgressMetrics, ProgressMetrics } from '../../utils/businessIntelligence';
import './GroupPurchaseProgress.css';

const GroupPurchaseProgressComponent: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [progressData, setProgressData] = useState<GroupPurchaseProgress[]>([]);
  const [metrics, setMetrics] = useState<ProgressMetrics>({
    totalActive: 0,
    totalCompleted: 0,
    totalRevenue: 0,
    avgProgress: 0,
    topPerforming: []
  });

  const loadData = () => {
    setLoading(true);
    setTimeout(() => {
      const data = generateMockProgressData(20);
      const calculatedMetrics = calculateProgressMetrics(data);
      setProgressData(data);
      setMetrics(calculatedMetrics);
      setLoading(false);
    }, 500);
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="group-purchase-progress">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="group-purchase-progress">
      {/* 組件內容將在這裡添加 */}
    </div>
  );
};

export default GroupPurchaseProgressComponent;
```

**Step 2: 驗證 TypeScript 編譯**

```bash
cd admin-web && npm run build
```

預期：編譯成功，無錯誤

**Step 3: 提交基礎組件**

```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 創建團購進度組件基礎結構"
```

---

### Task 3: 實現統計卡片組件

**Files:**
- Modify: `admin-web/src/components/business/GroupPurchaseProgress.tsx`

**Step 1: 添加統計卡片 JSX**

```typescript
// 在 return 語句中添加統計卡片
<Row gutter={[16, 16]} className="stats-cards">
  <Col xs={24} sm={12} lg={6}>
    <Card className="stat-card">
      <Statistic
        title="進行中團購"
        value={metrics.totalActive}
        prefix={<ClockCircleOutlined />}
        valueStyle={{ color: '#1890ff' }}
      />
      <div className="stat-description">活躍團購活動</div>
    </Card>
  </Col>
  <Col xs={24} sm={12} lg={6}>
    <Card className="stat-card">
      <Statistic
        title="已完成團購"
        value={metrics.totalCompleted}
        prefix={<CheckCircleOutlined />}
        valueStyle={{ color: '#52c41a' }}
      />
      <div className="stat-description">成功完成活動</div>
    </Card>
  </Col>
  <Col xs={24} sm={12} lg={6}>
    <Card className="stat-card">
      <Statistic
        title="總營收"
        value={metrics.totalRevenue}
        prefix={<DollarOutlined />}
        valueStyle={{ color: '#faad14' }}
        formatter={(value) => `NT$ ${value?.toLocaleString()}`}
      />
      <div className="stat-description">累計收入</div>
    </Card>
  </Col>
  <Col xs={24} sm={12} lg={6}>
    <Card className="stat-card">
      <Statistic
        title="平均進度"
        value={metrics.avgProgress}
        suffix="%"
        valueStyle={{ color: '#722ed1' }}
      />
      <Progress percent={metrics.avgProgress} size="small" />
    </Card>
  </Col>
</Row>
```

**Step 2: 添加刷新按鈕**

```typescript
// 在統計卡片後添加刷新按鈕
<Row justify="end" className="refresh-row">
  <Col>
    <Button 
      type="primary" 
      icon={<ReloadOutlined />} 
      onClick={loadData}
      loading={loading}
    >
      刷新數據
    </Button>
  </Col>
</Row>
```

**Step 3: 驗證組件渲染**

```bash
cd admin-web && npm run build
```

預期：編譯成功

**Step 4: 提交統計卡片實現**

```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 實現統計卡片和刷新功能"
```

---

### Task 4: 實現進度明細表格

**Files:**
- Modify: `admin-web/src/components/business/GroupPurchaseProgress.tsx`

**Step 1: 定義表格列配置**

```typescript
// 在組件函數內添加表格列定義
const columns = [
  {
    title: '商品名稱',
    dataIndex: 'productName',
    key: 'productName',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      a.productName.localeCompare(b.productName),
  },
  {
    title: '供應商',
    dataIndex: 'supplier',
    key: 'supplier',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      a.supplier.localeCompare(b.supplier),
  },
  {
    title: '目標數量',
    dataIndex: 'targetQuantity',
    key: 'targetQuantity',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      a.targetQuantity - b.targetQuantity,
  },
  {
    title: '當前數量',
    dataIndex: 'currentQuantity',
    key: 'currentQuantity',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      a.currentQuantity - b.currentQuantity,
  },
  {
    title: '進度',
    dataIndex: 'progress',
    key: 'progress',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      a.progress - b.progress,
    render: (progress: number) => (
      <Progress percent={progress} size="small" />
    ),
  },
  {
    title: '狀態',
    dataIndex: 'status',
    key: 'status',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      a.status.localeCompare(b.status),
    render: (status: string) => {
      let color = 'default';
      let text = '未知';
      
      switch (status) {
        case 'active':
          color = 'blue';
          text = '進行中';
          break;
        case 'completed':
          color = 'green';
          text = '已完成';
          break;
        case 'cancelled':
          color = 'red';
          text = '已取消';
          break;
      }
      
      return <Tag color={color}>{text}</Tag>;
    },
  },
  {
    title: '截止日期',
    dataIndex: 'deadline',
    key: 'deadline',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
  },
  {
    title: '營收',
    dataIndex: 'revenue',
    key: 'revenue',
    sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => 
      a.revenue - b.revenue,
    render: (revenue: number) => `NT$ ${revenue.toLocaleString()}`,
  },
];
```

**Step 2: 添加表格組件**

```typescript
// 在刷新按鈕後添加表格
<Card title="團購進度明細" className="progress-table-card">
  <Table
    columns={columns}
    dataSource={progressData}
    rowKey="id"
    pagination={{ pageSize: 5 }}
    loading={loading}
    size="middle"
  />
</Card>
```

**Step 3: 驗證表格渲染**

```bash
cd admin-web && npm run build
```

預期：編譯成功

**Step 4: 提交表格實現**

```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 實現進度明細表格"
```

---

### Task 5: 實現表現最佳團購卡片

**Files:**
- Modify: `admin-web/src/components/business/GroupPurchaseProgress.tsx`

**Step 1: 添加最佳表現卡片組件**

```typescript
// 在表格後添加最佳表現卡片
<Card title="表現最佳團購" className="top-performing-card">
  <Row gutter={[16, 16]}>
    {metrics.topPerforming.map((item, index) => (
      <Col xs={24} md={8} key={item.id}>
        <Card className="top-performing-item">
          <div className="top-performing-header">
            <div className="rank-badge">{index + 1}</div>
            <h4 className="product-name">{item.productName}</h4>
          </div>
          <div className="top-performing-content">
            <div className="supplier-info">
              <span className="label">供應商:</span>
              <span className="value">{item.supplier}</span>
            </div>
            <div className="progress-info">
              <span className="label">進度:</span>
              <span className="value">{item.progress}%</span>
              <Progress percent={item.progress} size="small" />
            </div>
            <div className="quantity-info">
              <span className="label">數量:</span>
              <span className="value">
                {item.currentQuantity} / {item.targetQuantity}
              </span>
            </div>
            <div className="revenue-info">
              <span className="label">營收:</span>
              <span className="value">NT$ {item.revenue.toLocaleString()}</span>
            </div>
          </div>
        </Card>
      </Col>
    ))}
  </Row>
</Card>
```

**Step 2: 添加空狀態處理**

```typescript
// 修改最佳表現卡片部分，添加空狀態
{metrics.topPerforming.length > 0 ? (
  <Row gutter={[16, 16]}>
    {metrics.topPerforming.map((item, index) => (
      // ... 卡片內容
    ))}
  </Row>
) : (
  <div className="empty-state">
    <FireOutlined style={{ fontSize: 48, color: '#faad14' }} />
    <p>暫無表現最佳團購數據</p>
  </div>
)}
```

**Step 3: 驗證最佳表現卡片**

```bash
cd admin-web && npm run build
```

預期：編譯成功

**Step 4: 提交最佳表現卡片**

```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx
git commit -m "feat: 實現表現最佳團購卡片"
```

---

### Task 6: 創建 CSS 樣式文件

**Files:**
- Modify: `admin-web/src/components/business/GroupPurchaseProgress.css`

**Step 1: 創建基礎樣式**

```css
.group-purchase-progress {
  padding: 16px;
}

/* 統計卡片樣式 */
.stats-cards {
  margin-bottom: 24px;
}

.stat-card {
  height: 100%;
  border-radius: 8px;
  border: 1px solid #303030;
  background: #141414;
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.stat-card .ant-statistic-title {
  color: #8c8c8c;
  font-size: 14px;
}

.stat-card .ant-statistic-content {
  font-size: 24px;
}

.stat-description {
  margin-top: 8px;
  color: #595959;
  font-size: 12px;
}

/* 刷新按鈕行 */
.refresh-row {
  margin-bottom: 24px;
}

/* 表格卡片樣式 */
.progress-table-card {
  margin-bottom: 24px;
  border-radius: 8px;
  border: 1px solid #303030;
  background: #141414;
}

.progress-table-card .ant-card-head {
  border-bottom: 1px solid #303030;
}

.progress-table-card .ant-card-head-title {
  color: #ffffff;
  font-weight: 600;
}

/* 最佳表現卡片樣式 */
.top-performing-card {
  border-radius: 8px;
  border: 1px solid #303030;
  background: #141414;
}

.top-performing-card .ant-card-head {
  border-bottom: 1px solid #303030;
}

.top-performing-card .ant-card-head-title {
  color: #ffffff;
  font-weight: 600;
}

.top-performing-item {
  height: 100%;
  border-radius: 6px;
  border: 1px solid #434343;
  background: #1f1f1f;
  transition: all 0.3s ease;
}

.top-performing-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.top-performing-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.rank-badge {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #722ed1, #1890ff);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  margin-right: 12px;
}

.product-name {
  margin: 0;
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.top-performing-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.top-performing-content .label {
  color: #8c8c8c;
  font-size: 12px;
  margin-right: 8px;
}

.top-performing-content .value {
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
}

.progress-info .ant-progress {
  margin-top: 4px;
}

/* 空狀態樣式 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 0;
  color: #8c8c8c;
}

.empty-state p {
  margin-top: 16px;
  font-size: 14px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .group-purchase-progress {
    padding: 12px;
  }
  
  .stats-cards {
    margin-bottom: 16px;
  }
  
  .stat-card .ant-statistic-content {
    font-size: 20px;
  }
  
  .product-name {
    font-size: 14px;
  }
}

@media (max-width: 576px) {
  .group-purchase-progress {
    padding: 8px;
  }
  
  .top-performing-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .rank-badge {
    margin-bottom: 8px;
  }
}
```

**Step 2: 驗證 CSS 樣式**

```bash
cd admin-web && npm run build
```

預期：編譯成功

**Step 3: 提交 CSS 樣式**

```bash
git add admin-web/src/components/business/GroupPurchaseProgress.css
git commit -m "feat: 添加團購進度組件 CSS 樣式"
```

---

### Task 7: 添加加載狀態和錯誤處理

**Files:**
- Modify: `admin-web/src/components/business/GroupPurchaseProgress.tsx`

**Step 1: 添加錯誤狀態處理**

```typescript
// 修改組件狀態
const [loading, setLoading] = useState<boolean>(true);
const [error, setError] = useState<string | null>(null);
const [progressData, setProgressData] = useState<GroupPurchaseProgress[]>([]);
const [metrics, setMetrics] = useState<ProgressMetrics>({
  totalActive: 0,
  totalCompleted: 0,
  totalRevenue: 0,
  avgProgress: 0,
  topPerforming: []
});

const loadData = () => {
  setLoading(true);
  setError(null);
  setTimeout(() => {
    try {
      const data = generateMockProgressData(20);
      const calculatedMetrics = calculateProgressMetrics(data);
      setProgressData(data);
      setMetrics(calculatedMetrics);
    } catch (err) {
      setError('加載數據失敗，請稍後重試');
      console.error('加載團購數據失敗:', err);
    } finally {
      setLoading(false);
    }
  }, 500);
};
```

**Step 2: 添加錯誤顯示組件**

```typescript
// 修改加載狀態檢查
if (loading && progressData.length === 0) {
  return (
    <div className="group-purchase-progress">
      <Spin size="large" tip="加載團購數據中..." />
    </div>
  );
}

if (error) {
  return (
    <div className="group-purchase-progress">
      <Card className="error-card">
        <div className="error-content">
          <div className="error-icon">⚠️</div>
          <h3>數據加載失敗</h3>
          <p>{error}</p>
          <Button type="primary" onClick={loadData} icon={<ReloadOutlined />}>
            重試
          </Button>
        </div>
      </Card>
    </div>
  );
}

// 在 CSS 中添加錯誤樣式
.error-card {
  text-align: center;
  padding: 48px;
  border-radius: 8px;
  border: 1px solid #ff4d4f;
  background: #2a1215;
}

.error-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.error-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.error-content h3 {
  color: #ff4d4f;
  margin: 0;
}

.error-content p {
  color: #8c8c8c;
  margin: 0;
}
```

**Step 3: 驗證錯誤處理**

```bash
cd admin-web && npm run build
```

預期：編譯成功

**Step 4: 提交錯誤處理**

```bash
git add admin-web/src/components/business/GroupPurchaseProgress.tsx admin-web/src/components/business/GroupPurchaseProgress.css
git commit -m "feat: 添加加載狀態和錯誤處理"
```

---

### Task 8: 最終測試和驗證

**Files:**
- Test: `admin-web/src/components/business/GroupPurchaseProgress.tsx`
- Test: `admin-web/src/components/business/GroupPurchaseProgress.css`

**Step 1: 運行 TypeScript 編譯檢查**

```bash
cd admin-web && npm run build
```

預期：編譯成功，無錯誤

**Step 2: 運行 ESLint 檢查**

```bash
cd admin-web && npm run lint
```

預期：通過檢查，無錯誤

**Step 3: 創建簡單測試文件**

```bash
touch admin-web/src/components/business/__tests__/GroupPurchaseProgress.test.tsx
```

```typescript
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import GroupPurchaseProgress from '../GroupPurchaseProgress';

describe('GroupPurchaseProgress', () => {
  it('渲染組件標題', () => {
    render(<GroupPurchaseProgress />);
    expect(screen.getByText('團購進度明細')).toBeInTheDocument();
    expect(screen.getByText('表現最佳團購')).toBeInTheDocument();
  });

  it('顯示統計卡片', () => {
    render(<GroupPurchaseProgress />);
    expect(screen.getByText('進行中團購')).toBeInTheDocument();
    expect(screen.getByText('已完成團購')).toBeInTheDocument();
    expect(screen.getByText('總營收')).toBeInTheDocument();
    expect(screen.getByText('平均進度')).toBeInTheDocument();
  });

  it('刷新按鈕正常工作', () => {
    render(<GroupPurchaseProgress />);
    const refreshButton = screen.getByText('刷新數據');
    expect(refreshButton).toBeInTheDocument();
    fireEvent.click(refreshButton);
  });
});
```

**Step 4: 運行測試**

```bash
cd admin-web && npm test -- GroupPurchaseProgress.test.tsx
```

預期：測試通過

**Step 5: 最終提交**

```bash
git add admin-web/src/components/business/
git commit -m "feat: 完成團購進度組件開發"
```

---

## 執行選項

計劃已完成並保存到 `docs/plans/2026-03-01-group-purchase-progress-component.md`。兩個執行選項：

**1. 子代理驅動（本會話）** - 我為每個任務派遣新的子代理，在任務之間進行審查，快速迭代

**2. 並行會話（分開）** - 使用 executing-plans 打開新會話，批量執行並設置檢查點

**選擇哪種方法？**