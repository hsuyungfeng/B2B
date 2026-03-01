import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Progress, 
  Table, 
  Tag, 
  Statistic, 
  Typography, 
  Space, 
  Button,
  Tooltip
} from 'antd';
import { 
  ShoppingOutlined, 
  CheckCircleOutlined, 
  DollarOutlined, 
  LineChartOutlined,
  FireOutlined,
  CalendarOutlined,
  TeamOutlined,
  TrophyOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import type { GroupPurchaseProgress, ProgressMetrics } from '../../utils/businessIntelligence';
import { generateMockProgressData, calculateProgressMetrics } from '../../utils/businessIntelligence';
import './GroupPurchaseProgress.css';

interface GroupPurchaseProgressProps {
  showTitle?: boolean;
}

const { Title, Text } = Typography;

const GroupPurchaseProgressComponent: React.FC<GroupPurchaseProgressProps> = ({ showTitle = true }) => {
  const [data, setData] = useState<GroupPurchaseProgress[]>([]);
  const [metrics, setMetrics] = useState<ProgressMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setLoading(true);
    setTimeout(() => {
      const mockData = generateMockProgressData();
      const calculatedMetrics = calculateProgressMetrics(mockData);
      setData(mockData);
      setMetrics(calculatedMetrics);
      setLoading(false);
    }, 500);
  };

  const columns = [
    {
      title: '團購編號',
      dataIndex: 'id',
      key: 'id',
      width: 100,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.id.localeCompare(b.id),
    },
    {
      title: '商品名稱',
      dataIndex: 'productName',
      key: 'productName',
      width: 150,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.productName.localeCompare(b.productName),
    },
    {
      title: '供應商',
      dataIndex: 'supplier',
      key: 'supplier',
      width: 120,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.supplier.localeCompare(b.supplier),
    },
    {
      title: '目標數量',
      dataIndex: 'targetQuantity',
      key: 'targetQuantity',
      width: 100,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.targetQuantity - b.targetQuantity,
      render: (value: number) => value.toLocaleString(),
    },
    {
      title: '當前數量',
      dataIndex: 'currentQuantity',
      key: 'currentQuantity',
      width: 100,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.currentQuantity - b.currentQuantity,
      render: (value: number) => value.toLocaleString(),
    },
    {
      title: '進度',
      dataIndex: 'progress',
      key: 'progress',
      width: 120,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.progress - b.progress,
      render: (value: number) => (
        <Progress 
          percent={value} 
          size="small" 
          strokeColor={value >= 100 ? '#10b981' : value >= 70 ? '#f59e0b' : '#3b82f6'}
        />
      ),
    },
    {
      title: '參與人數',
      dataIndex: 'participants',
      key: 'participants',
      width: 100,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.participants - b.participants,
      render: (value: number) => value.toLocaleString(),
    },
    {
      title: '營收',
      dataIndex: 'revenue',
      key: 'revenue',
      width: 120,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.revenue - b.revenue,
      render: (value: number) => `NT$${value.toLocaleString()}`,
    },
    {
      title: '截止日期',
      dataIndex: 'deadline',
      key: 'deadline',
      width: 120,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.deadline.localeCompare(b.deadline),
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      sorter: (a: GroupPurchaseProgress, b: GroupPurchaseProgress) => a.status.localeCompare(b.status),
      render: (status: 'active' | 'completed' | 'cancelled') => {
        const statusConfig = {
          active: { color: '#3b82f6', text: '進行中' },
          completed: { color: '#10b981', text: '已完成' },
          cancelled: { color: '#ef4444', text: '已取消' },
        };
        return (
          <Tag color={statusConfig[status].color}>
            {statusConfig[status].text}
          </Tag>
        );
      },
    },
  ];

  return (
    <div className="group-purchase-progress">
      {showTitle && (
        <div className="section-header">
          <Title level={3} style={{ margin: 0 }}>
            <ShoppingOutlined style={{ marginRight: 8 }} />
            商敏集購進度追蹤
          </Title>
          <Text type="secondary">即時追蹤團購活動進度與表現</Text>
          <Button 
            type="text" 
            icon={<ReloadOutlined />} 
            onClick={loadData}
            loading={loading}
            style={{ marginLeft: 'auto' }}
          >
            刷新數據
          </Button>
        </div>
      )}

      {/* 統計卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic
              title="進行中團購"
              value={metrics?.totalActive || 0}
              prefix={<ShoppingOutlined />}
              valueStyle={{ color: '#3b82f6' }}
            />
            <Text type="secondary">活躍中的團購活動</Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic
              title="已完成團購"
              value={metrics?.totalCompleted || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#10b981' }}
            />
            <Text type="secondary">成功完成的團購活動</Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic
              title="總營收"
              value={metrics?.totalRevenue || 0}
              prefix={<DollarOutlined />}
              suffix="NT$"
              valueStyle={{ color: '#f59e0b' }}
            />
            <Text type="secondary">所有團購活動總營收</Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic
              title="平均進度"
              value={metrics?.avgProgress || 0}
              prefix={<LineChartOutlined />}
              suffix="%"
              valueStyle={{ color: '#8b5cf6' }}
            />
            <Text type="secondary">所有團購平均進度</Text>
          </Card>
        </Col>
      </Row>

      {/* 進度明細表格 */}
      <Card 
        className="progress-table-card"
        title={
          <Space>
            <CalendarOutlined />
            <span>團購進度明細</span>
          </Space>
        }
        loading={loading}
      >
        <Table
          dataSource={data}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 5 }}
          size="middle"
          scroll={{ x: 800 }}
        />
      </Card>
    </div>
  );
};

export default GroupPurchaseProgressComponent;