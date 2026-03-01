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
  Button
} from 'antd';
import { 
  ShoppingOutlined, 
  CheckCircleOutlined, 
  DollarOutlined, 
  LineChartOutlined,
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

  useEffect(() => {
    const initializeData = () => {
      loadData();
    };
    initializeData();
  }, []);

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

      {/* 兩列布局：進度明細表格 + 表現最佳團購卡片 */}
      <Row gutter={[16, 16]}>
        {/* 左列：進度明細表格 (2/3) */}
        <Col xs={24} lg={16}>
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
        </Col>

        {/* 右列：表現最佳團購卡片 (1/3) */}
        <Col xs={24} lg={8}>
          <Card 
            className="top-performing-card"
            title={
              <Space>
                <TrophyOutlined />
                <span>表現最佳團購</span>
              </Space>
            }
            loading={loading}
          >
            {metrics?.topPerforming && metrics.topPerforming.length > 0 ? (
              <div className="top-performing-list">
                {metrics.topPerforming.map((item, index) => {
                  const rankColors = ['#f59e0b', '#94a3b8', '#d97706'];
                  const rankIcons = ['🥇', '🥈', '🥉'];
                  
                  return (
                    <div key={item.id} className="top-performing-item">
                      <div className="rank-badge" style={{ backgroundColor: rankColors[index] }}>
                        <span className="rank-icon">{rankIcons[index]}</span>
                        <span className="rank-number">第{index + 1}名</span>
                      </div>
                      
                      <div className="item-content">
                        <div className="item-header">
                          <Text strong className="product-name">{item.productName}</Text>
                          <Text type="secondary" className="supplier">{item.supplier}</Text>
                        </div>
                        
                        <div className="progress-section">
                          <div className="progress-info">
                            <Text type="secondary">進度</Text>
                            <Text strong>{item.progress}%</Text>
                          </div>
                          <Progress 
                            percent={item.progress} 
                            size="small" 
                            strokeColor={rankColors[index]}
                            strokeWidth={6}
                          />
                        </div>
                        
                        <Row gutter={8} className="stats-row">
                          <Col span={12}>
                            <div className="stat-item">
                              <TeamOutlined className="stat-icon" />
                              <div>
                                <Text type="secondary" className="stat-label">參與人數</Text>
                                <Text strong className="stat-value">{item.participants.toLocaleString()}</Text>
                              </div>
                            </div>
                          </Col>
                          <Col span={12}>
                            <div className="stat-item">
                              <DollarOutlined className="stat-icon" />
                              <div>
                                <Text type="secondary" className="stat-label">營收</Text>
                                <Text strong className="stat-value">NT${item.revenue.toLocaleString()}</Text>
                              </div>
                            </div>
                          </Col>
                        </Row>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="no-data">
                <Text type="secondary">暫無表現最佳團購數據</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default GroupPurchaseProgressComponent;