import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  Input,
  Select,
  Modal,
  Form,
  message,
  Typography,
  Row,
  Col,
  Statistic,
  Progress,
  Tooltip,
  Avatar,
  Timeline,
  Switch,
  DatePicker,
  Tabs,
  Badge,
} from 'antd';
import {
  SearchOutlined,
  EyeOutlined,

  CloseCircleOutlined,
  WarningOutlined,
  TeamOutlined,
  DollarOutlined,
  BarChartOutlined,
  ExportOutlined,
  ReloadOutlined,
  SettingOutlined,
  UserOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './AdminMonitoringPage.css';

const { Title, Text } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;
const { RangePicker } = DatePicker;

interface PlatformStats {
  totalSuppliers: number;
  totalLeaders: number;
  totalConsumers: number;
  totalRelationships: number;
  activeRelationships: number;
  pendingRequests: number;
  totalRevenue: number;
  platformFee: number;
  averageDistance: number;
  approvalRate: number;
  rejectionRate: number;
}

interface RelationshipAlert {
  id: string;
  type: 'distance_violation' | 'suspicious_activity' | 'inactive_relationship' | 'high_rejection_rate';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  relatedEntity: {
    type: 'supplier' | 'leader' | 'consumer' | 'relationship';
    id: string;
    name: string;
  };
  createdAt: string;
  resolved: boolean;
}

interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  userEmail: string;
  userRole: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

interface SystemHealth {
  status: 'healthy' | 'warning' | 'error';
  apiLatency: number;
  databaseLatency: number;
  memoryUsage: number;
  cpuUsage: number;
  activeConnections: number;
  lastCheck: string;
}

interface TopPerformer {
  id: string;
  name: string;
  type: 'supplier' | 'leader';
  metrics: {
    totalRelationships: number;
    activeRelationships: number;
    approvalRate: number;
    revenue: number;
    rating: number;
  };
}

const AdminMonitoringPage: React.FC = () => {
  const { user: _user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'alerts' | 'audit' | 'performance' | 'settings'>('overview');
  const [stats, setStats] = useState<PlatformStats>({
    totalSuppliers: 0,
    totalLeaders: 0,
    totalConsumers: 0,
    totalRelationships: 0,
    activeRelationships: 0,
    pendingRequests: 0,
    totalRevenue: 0,
    platformFee: 0,
    averageDistance: 0,
    approvalRate: 0,
    rejectionRate: 0,
  });
  const [alerts, setAlerts] = useState<RelationshipAlert[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    status: 'healthy',
    apiLatency: 0,
    databaseLatency: 0,
    memoryUsage: 0,
    cpuUsage: 0,
    activeConnections: 0,
    lastCheck: '',
  });
  const [topPerformers, setTopPerformers] = useState<TopPerformer[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [dateRange, setDateRange] = useState<[any, any] | null>(null);
  const [alertFilter, setAlertFilter] = useState<string>('all');
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [_settings, setSettings] = useState({
    autoApproveDistance: 5,
    maxDistanceLimit: 50,
    alertThreshold: 10,
    auditLogRetention: 90,
    enableRealTimeMonitoring: true,
    enableEmailAlerts: true,
  });
  const [settingsForm] = Form.useForm();

  useEffect(() => {
    loadData();
    // 設置定時刷新
    const interval = setInterval(() => {
      if (activeTab === 'overview') {
        loadOverviewData();
      }
    }, 30000); // 每30秒刷新一次

    return () => clearInterval(interval);
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        await loadOverviewData();
      } else if (activeTab === 'alerts') {
        const response = await api.get('/admin/monitoring/alerts', {
          params: { status: alertFilter }
        });
        setAlerts(response.data);
      } else if (activeTab === 'audit') {
        const params: any = {};
        if (dateRange) {
          params.startDate = dateRange[0].toISOString();
          params.endDate = dateRange[1].toISOString();
        }
        const response = await api.get('/admin/monitoring/audit-logs', { params });
        setAuditLogs(response.data);
      } else if (activeTab === 'performance') {
        const response = await api.get('/admin/monitoring/top-performers');
        setTopPerformers(response.data);
      } else if (activeTab === 'settings') {
        const response = await api.get('/admin/monitoring/settings');
        setSettings(response.data);
        settingsForm.setFieldsValue(response.data);
      }
    } catch (error) {
      message.error('載入數據失敗');
      console.error('載入數據失敗:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadOverviewData = async () => {
    try {
      const [statsResponse, healthResponse, alertsResponse] = await Promise.all([
        api.get('/admin/monitoring/stats'),
        api.get('/admin/monitoring/system-health'),
        api.get('/admin/monitoring/alerts', { params: { limit: 5 } }),
      ]);
      
      setStats(statsResponse.data);
      setSystemHealth(healthResponse.data);
      setAlerts(alertsResponse.data);
    } catch (error) {
      console.error('載入概覽數據失敗:', error);
    }
  };

  const handleRefresh = () => {
    loadData();
  };

  const handleSearch = () => {
    loadData();
  };

  const handleResolveAlert = async (alertId: string) => {
    try {
      await api.put(`/admin/monitoring/alerts/${alertId}/resolve`);
      message.success('警報已標記為已解決');
      loadData();
    } catch (error) {
      message.error('處理警報失敗');
      console.error('處理警報失敗:', error);
    }
  };

  const handleExportData = async (type: string) => {
    try {
      const response = await api.get(`/admin/monitoring/export/${type}`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      message.success('數據導出成功');
    } catch (error) {
      message.error('導出數據失敗');
      console.error('導出數據失敗:', error);
    }
  };

  const handleSaveSettings = async (values: any) => {
    try {
      await api.put('/admin/monitoring/settings', values);
      message.success('設置已保存');
      setIsSettingsModalVisible(false);
      loadData();
    } catch (error) {
      message.error('保存設置失敗');
      console.error('保存設置失敗:', error);
    }
  };

  const getAlertSeverityTag = (severity: string) => {
    const severityMap: Record<string, { color: string; icon: React.ReactNode }> = {
      low: { color: 'blue', icon: <EyeOutlined /> },
      medium: { color: 'orange', icon: <WarningOutlined /> },
      high: { color: 'red', icon: <WarningOutlined /> },
      critical: { color: 'magenta', icon: <CloseCircleOutlined /> },
    };
    
    const severityInfo = severityMap[severity];
    return (
      <Tag color={severityInfo.color} icon={severityInfo.icon}>
        {severity.toUpperCase()}
      </Tag>
    );
  };

  const getAlertTypeTag = (type: string) => {
    const typeMap: Record<string, { color: string; text: string }> = {
      distance_violation: { color: 'volcano', text: '距離違規' },
      suspicious_activity: { color: 'red', text: '可疑活動' },
      inactive_relationship: { color: 'orange', text: '非活躍關係' },
      high_rejection_rate: { color: 'purple', text: '高拒絕率' },
    };
    
    const typeInfo = typeMap[type];
    return typeInfo ? (
      <Tag color={typeInfo.color}>{typeInfo.text}</Tag>
    ) : (
      <Tag>{type}</Tag>
    );
  };

  const getHealthStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      healthy: { color: 'success', text: '健康' },
      warning: { color: 'warning', text: '警告' },
      error: { color: 'error', text: '錯誤' },
    };
    
    const statusInfo = statusMap[status];
    return (
      <Tag color={statusInfo.color}>
        {statusInfo.text}
      </Tag>
    );
  };

  const alertColumns = [
    {
      title: '嚴重程度',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity: string) => getAlertSeverityTag(severity),
      sorter: (a: RelationshipAlert, b: RelationshipAlert) => {
        const order = { critical: 4, high: 3, medium: 2, low: 1 };
        return order[a.severity] - order[b.severity];
      },
    },
    {
      title: '類型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => getAlertTypeTag(type),
    },
    {
      title: '標題',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: RelationshipAlert) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{title}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.description}
          </div>
        </div>
      ),
    },
    {
      title: '相關實體',
      dataIndex: 'relatedEntity',
      key: 'relatedEntity',
      render: (entity: RelationshipAlert['relatedEntity']) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{entity.name}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {entity.type} • ID: {entity.id.substring(0, 8)}...
          </div>
        </div>
      ),
    },
    {
      title: '創建時間',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleString(),
      sorter: (a: RelationshipAlert, b: RelationshipAlert) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    {
      title: '狀態',
      dataIndex: 'resolved',
      key: 'resolved',
      render: (resolved: boolean) => (
        resolved ? (
          <Tag color="success">已解決</Tag>
        ) : (
          <Tag color="processing">待處理</Tag>
        )
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: RelationshipAlert) => (
        <Space size="small">
          {!record.resolved && (
            <Button 
              size="small" 
              type="primary"
              onClick={() => handleResolveAlert(record.id)}
            >
              標記為已解決
            </Button>
          )}
          <Button 
            size="small"
            onClick={() => {
              // 查看詳情
              Modal.info({
                title: '警報詳情',
                content: (
                  <div>
                    <p><strong>標題：</strong>{record.title}</p>
                    <p><strong>描述：</strong>{record.description}</p>
                    <p><strong>嚴重程度：</strong>{getAlertSeverityTag(record.severity)}</p>
                    <p><strong>類型：</strong>{getAlertTypeTag(record.type)}</p>
                    <p><strong>相關實體：</strong>{record.relatedEntity.name} ({record.relatedEntity.type})</p>
                    <p><strong>創建時間：</strong>{new Date(record.createdAt).toLocaleString()}</p>
                  </div>
                ),
                width: 600,
              });
            }}
          >
            查看詳情
          </Button>
        </Space>
      ),
    },
  ];

  const auditColumns = [
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      render: (action: string) => (
        <Tag color="blue">{action}</Tag>
      ),
    },
    {
      title: '實體類型',
      dataIndex: 'entityType',
      key: 'entityType',
    },
    {
      title: '用戶',
      dataIndex: 'userEmail',
      key: 'user',
      render: (email: string, record: AuditLog) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{email}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.userRole} • {record.ipAddress}
          </div>
        </div>
      ),
    },
    {
      title: '詳情',
      dataIndex: 'details',
      key: 'details',
      render: (details: Record<string, any>) => (
        <Tooltip title={JSON.stringify(details, null, 2)}>
          <Button type="link" size="small">
            查看詳情
          </Button>
        </Tooltip>
      ),
    },
    {
      title: '時間',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleString(),
      sorter: (a: AuditLog, b: AuditLog) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
  ];

  const performanceColumns = [
    {
      title: '排名',
      key: 'rank',
      render: (_: any, __: any, index: number) => (
        <Badge 
          count={index + 1} 
          style={{ 
            backgroundColor: index < 3 ? '#1890ff' : '#d9d9d9',
            color: '#fff',
          }}
        />
      ),
    },
    {
      title: '名稱',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: TopPerformer) => (
        <Space>
          <Avatar 
            icon={record.type === 'supplier' ? <ShopOutlined /> : <UserOutlined />}
            style={{ backgroundColor: record.type === 'supplier' ? '#1890ff' : '#52c41a' }}
          />
          <div>
            <div style={{ fontWeight: 'bold' }}>{name}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>
              {record.type === 'supplier' ? '供應商' : '團購主'}
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: '總關係數',
      dataIndex: ['metrics', 'totalRelationships'],
      key: 'totalRelationships',
      sorter: (a: TopPerformer, b: TopPerformer) => 
        a.metrics.totalRelationships - b.metrics.totalRelationships,
    },
    {
      title: '活躍關係',
      dataIndex: ['metrics', 'activeRelationships'],
      key: 'activeRelationships',
      sorter: (a: TopPerformer, b: TopPerformer) => 
        a.metrics.activeRelationships - b.metrics.activeRelationships,
    },
    {
      title: '批准率',
      dataIndex: ['metrics', 'approvalRate'],
      key: 'approvalRate',
      render: (rate: number) => `${(rate * 100).toFixed(1)}%`,
      sorter: (a: TopPerformer, b: TopPerformer) => 
        a.metrics.approvalRate - b.metrics.approvalRate,
    },
    {
      title: '收入',
      dataIndex: ['metrics', 'revenue'],
      key: 'revenue',
      render: (revenue: number) => `$${revenue.toFixed(2)}`,
      sorter: (a: TopPerformer, b: TopPerformer) => 
        a.metrics.revenue - b.metrics.revenue,
    },
    {
      title: '評分',
      dataIndex: ['metrics', 'rating'],
      key: 'rating',
      render: (rating: number) => (
        <Space>
          <StarOutlined style={{ color: '#faad14' }} />
          <span>{rating.toFixed(1)}</span>
        </Space>
      ),
      sorter: (a: TopPerformer, b: TopPerformer) => 
        a.metrics.rating - b.metrics.rating,
    },
  ];

  const renderOverview = () => {
    return (
      <>
        {/* 系統健康狀態 */}
        <Card 
          title="系統健康狀態" 
          extra={getHealthStatusTag(systemHealth.status)}
          style={{ marginBottom: 24 }}
        >
          <Row gutter={16}>
            <Col span={6}>
              <Statistic
                title="API延遲"
                value={systemHealth.apiLatency}
                suffix="ms"
                valueStyle={{ 
                  color: systemHealth.apiLatency < 100 ? '#52c41a' : 
                         systemHealth.apiLatency < 500 ? '#faad14' : '#ff4d4f'
                }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="數據庫延遲"
                value={systemHealth.databaseLatency}
                suffix="ms"
                valueStyle={{ 
                  color: systemHealth.databaseLatency < 50 ? '#52c41a' : 
                         systemHealth.databaseLatency < 200 ? '#faad14' : '#ff4d4f'
                }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="內存使用率"
                value={systemHealth.memoryUsage}
                suffix="%"
                valueStyle={{ 
                  color: systemHealth.memoryUsage < 70 ? '#52c41a' : 
                         systemHealth.memoryUsage < 90 ? '#faad14' : '#ff4d4f'
                }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="CPU使用率"
                value={systemHealth.cpuUsage}
                suffix="%"
                valueStyle={{ 
                  color: systemHealth.cpuUsage < 60 ? '#52c41a' : 
                         systemHealth.cpuUsage < 85 ? '#faad14' : '#ff4d4f'
                }}
              />
            </Col>
          </Row>
          <div style={{ marginTop: 16, fontSize: '12px', color: '#666' }}>
            最後檢查: {new Date(systemHealth.lastCheck).toLocaleString()}
          </div>
        </Card>

        {/* 平台統計 */}
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="總用戶數"
                value={stats.totalSuppliers + stats.totalLeaders + stats.totalConsumers}
                prefix={<TeamOutlined />}
                valueStyle={{ color: '#1890ff' }}
              />
              <div style={{ marginTop: 8, fontSize: '12px', color: '#666' }}>
                供應商: {stats.totalSuppliers} | 團購主: {stats.totalLeaders} | 消費者: {stats.totalConsumers}
              </div>
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="總關係數"
                value={stats.totalRelationships}
                prefix={<BarChartOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
              <div style={{ marginTop: 8, fontSize: '12px', color: '#666' }}>
                活躍: {stats.activeRelationships} | 待處理: {stats.pendingRequests}
              </div>
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="平台收入"
                value={stats.platformFee}
                prefix={<DollarOutlined />}
                valueStyle={{ color: '#fa8c16' }}
              />
              <div style={{ marginTop: 8, fontSize: '12px', color: '#666' }}>
                總收入: ${stats.totalRevenue.toFixed(2)}
              </div>
            </Card>
          </Col>
        </Row>

        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={12}>
            <Card title="關係統計" size="small">
              <Row gutter={16}>
                <Col span={12}>
                  <Progress
                    type="dashboard"
                    percent={stats.approvalRate * 100}
                    format={(percent) => `${percent?.toFixed(1)}%`}
                    strokeColor="#52c41a"
                  />
                  <div style={{ textAlign: 'center', marginTop: 8 }}>
                    <Text type="secondary">批准率</Text>
                  </div>
                </Col>
                <Col span={12}>
                  <Progress
                    type="dashboard"
                    percent={stats.rejectionRate * 100}
                    format={(percent) => `${percent?.toFixed(1)}%`}
                    strokeColor="#ff4d4f"
                  />
                  <div style={{ textAlign: 'center', marginTop: 8 }}>
                    <Text type="secondary">拒絕率</Text>
                  </div>
                </Col>
              </Row>
              <div style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text>平均距離</Text>
                  <Text strong>{stats.averageDistance.toFixed(2)} 公里</Text>
                </div>
                <Progress 
                  percent={Math.min(100, (stats.averageDistance / 50) * 100)}
                  status={stats.averageDistance <= 5 ? 'success' : stats.averageDistance <= 20 ? 'normal' : 'exception'}
                  showInfo={false}
                />
              </div>
            </Card>
          </Col>
          <Col span={12}>
            <Card title="最近警報" size="small" extra={
              <Button type="link" onClick={() => setActiveTab('alerts')}>
                查看全部
              </Button>
            }>
              {alerts.length > 0 ? (
                <Timeline>
                  {alerts.slice(0, 5).map((alert) => (
                    <Timeline.Item
                      key={alert.id}
                      color={
                        alert.severity === 'critical' ? 'red' :
                        alert.severity === 'high' ? 'orange' :
                        alert.severity === 'medium' ? 'blue' : 'green'
                      }
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <Text strong>{alert.title}</Text>
                          <div style={{ fontSize: '12px', color: '#666' }}>
                            {alert.description}
                          </div>
                        </div>
                        <div>
                          {getAlertSeverityTag(alert.severity)}
                        </div>
                      </div>
                    </Timeline.Item>
                  ))}
                </Timeline>
              ) : (
                <div style={{ textAlign: 'center', padding: '24px', color: '#999' }}>
                  暫無警報
                </div>
              )}
            </Card>
          </Col>
        </Row>

        {/* 快速操作 */}
        <Card title="快速操作" size="small">
          <Space wrap>
            <Button 
              type="primary" 
              icon={<ExportOutlined />}
              onClick={() => handleExportData('stats')}
            >
              導出統計數據
            </Button>
            <Button 
              icon={<ReloadOutlined />}
              onClick={handleRefresh}
            >
              刷新數據
            </Button>
            <Button 
              icon={<SettingOutlined />}
              onClick={() => setIsSettingsModalVisible(true)}
            >
              監控設置
            </Button>
            <Button 
              type="dashed"
              onClick={() => setActiveTab('audit')}
            >
              查看審計日誌
            </Button>
            <Button 
              type="dashed"
              onClick={() => setActiveTab('performance')}
            >
              查看績效報告
            </Button>
          </Space>
        </Card>
      </>
    );
  };

  return (
    <div className="admin-monitoring-page">
      <Card>
        <Title level={2}>平台監控中心</Title>
        <Text type="secondary">實時監控平台運營狀態、關係管理和系統健康</Text>

        {/* 標籤頁 */}
        <Tabs 
          activeKey={activeTab} 
          onChange={(key) => setActiveTab(key as any)}
          style={{ marginTop: 24 }}
          tabBarExtraContent={
            <Space>
              <Button 
                icon={<ReloadOutlined />}
                onClick={handleRefresh}
                loading={loading}
              >
                刷新
              </Button>
            </Space>
          }
        >
          <TabPane tab="概覽" key="overview">
            {renderOverview()}
          </TabPane>
          <TabPane tab="警報管理" key="alerts">
            <div style={{ marginBottom: 16 }}>
              <Space>
                <Input
                  placeholder="搜索警報..."
                  prefix={<SearchOutlined />}
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 200 }}
                />
                <Select
                  placeholder="篩選狀態"
                  value={alertFilter}
                  onChange={setAlertFilter}
                  style={{ width: 120 }}
                >
                  <Option value="all">全部</Option>
                  <Option value="unresolved">未解決</Option>
                  <Option value="resolved">已解決</Option>
                </Select>
                <Select
                  placeholder="篩選嚴重程度"
                  style={{ width: 120 }}
                >
                  <Option value="all">全部</Option>
                  <Option value="critical">嚴重</Option>
                  <Option value="high">高</Option>
                  <Option value="medium">中</Option>
                  <Option value="low">低</Option>
                </Select>
                <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                  搜索
                </Button>
                <Button 
                  icon={<ExportOutlined />}
                  onClick={() => handleExportData('alerts')}
                >
                  導出警報
                </Button>
              </Space>
            </div>
            <Table
              columns={alertColumns}
              dataSource={alerts}
              rowKey="id"
              loading={loading}
              pagination={{ pageSize: 20 }}
            />
          </TabPane>
          <TabPane tab="審計日誌" key="audit">
            <div style={{ marginBottom: 16 }}>
              <Space>
                <RangePicker
                  onChange={(dates) => setDateRange(dates as [any, any])}
                  style={{ width: 300 }}
                />
                <Input
                  placeholder="搜索操作..."
                  prefix={<SearchOutlined />}
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 200 }}
                />
                <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                  搜索
                </Button>
                <Button 
                  icon={<ExportOutlined />}
                  onClick={() => handleExportData('audit')}
                >
                  導出日誌
                </Button>
              </Space>
            </div>
            <Table
              columns={auditColumns}
              dataSource={auditLogs}
              rowKey="id"
              loading={loading}
              pagination={{ pageSize: 20 }}
            />
          </TabPane>
          <TabPane tab="績效報告" key="performance">
            <div style={{ marginBottom: 16 }}>
              <Space>
                <Select
                  placeholder="篩選類型"
                  style={{ width: 120 }}
                >
                  <Option value="all">全部</Option>
                  <Option value="supplier">供應商</Option>
                  <Option value="leader">團購主</Option>
                </Select>
                <Button 
                  icon={<ExportOutlined />}
                  onClick={() => handleExportData('performance')}
                >
                  導出報告
                </Button>
              </Space>
            </div>
            <Table
              columns={performanceColumns}
              dataSource={topPerformers}
              rowKey="id"
              loading={loading}
              pagination={{ pageSize: 10 }}
            />
          </TabPane>
          <TabPane tab="設置" key="settings">
            <Card>
              <Form
                form={settingsForm}
                layout="vertical"
                onFinish={handleSaveSettings}
              >
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="自動批准距離限制（公里）"
                      name="autoApproveDistance"
                      rules={[{ required: true, message: '請輸入距離限制' }]}
                    >
                      <Input type="number" min={1} max={100} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="最大距離限制（公里）"
                      name="maxDistanceLimit"
                      rules={[{ required: true, message: '請輸入最大距離限制' }]}
                    >
                      <Input type="number" min={5} max={500} />
                    </Form.Item>
                  </Col>
                </Row>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="警報閾值（%）"
                      name="alertThreshold"
                      rules={[{ required: true, message: '請輸入警報閾值' }]}
                    >
                      <Input type="number" min={1} max={100} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="審計日誌保留天數"
                      name="auditLogRetention"
                      rules={[{ required: true, message: '請輸入保留天數' }]}
                    >
                      <Input type="number" min={1} max={365} />
                    </Form.Item>
                  </Col>
                </Row>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="啟用實時監控"
                      name="enableRealTimeMonitoring"
                      valuePropName="checked"
                    >
                      <Switch />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="啟用郵件警報"
                      name="enableEmailAlerts"
                      valuePropName="checked"
                    >
                      <Switch />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item>
                  <Space>
                    <Button type="primary" htmlType="submit">
                      保存設置
                    </Button>
                    <Button onClick={() => settingsForm.resetFields()}>
                      重置
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            </Card>
          </TabPane>
        </Tabs>
      </Card>

      {/* 設置 Modal */}
      <Modal
        title="監控設置"
        open={isSettingsModalVisible}
        onCancel={() => setIsSettingsModalVisible(false)}
        onOk={() => settingsForm.submit()}
        okText="保存"
        cancelText="取消"
        width={800}
      >
        <Form
          form={settingsForm}
          layout="vertical"
          onFinish={handleSaveSettings}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="自動批准距離限制（公里）"
                name="autoApproveDistance"
                rules={[{ required: true, message: '請輸入距離限制' }]}
              >
                <Input type="number" min={1} max={100} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="最大距離限制（公里）"
                name="maxDistanceLimit"
                rules={[{ required: true, message: '請輸入最大距離限制' }]}
              >
                <Input type="number" min={5} max={500} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="警報閾值（%）"
                name="alertThreshold"
                rules={[{ required: true, message: '請輸入警報閾值' }]}
              >
                <Input type="number" min={1} max={100} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="審計日誌保留天數"
                name="auditLogRetention"
                rules={[{ required: true, message: '請輸入保留天數' }]}
              >
                <Input type="number" min={1} max={365} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="啟用實時監控"
                name="enableRealTimeMonitoring"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="啟用郵件警報"
                name="enableEmailAlerts"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

// 添加缺失的 StarOutlined 組件
const StarOutlined = ({ style }: { style?: React.CSSProperties }) => (
  <span style={style}>★</span>
);

export default AdminMonitoringPage;