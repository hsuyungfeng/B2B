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
  Avatar,
  List,
} from 'antd';
import {
  SearchOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  UserOutlined,
  TeamOutlined,
  EnvironmentOutlined,
  StarOutlined,
  PhoneOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './LeaderConsumerRelationshipsPage.css';

const { Title, Text } = Typography;
const { Option } = Select;

interface Consumer {
  id: string;
  email: string;
  phone?: string;
  consumerProfile?: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    preferredCategories?: string[];
  };
}

interface LeaderConsumerRelationship {
  id: string;
  consumerId: string;
  consumer: Consumer;
  status: 'active' | 'inactive' | 'pending';
  statusDetail: 'pending' | 'approved' | 'rejected' | 'suspended' | 'terminated';
  distanceKm: number;
  approvedAt: string;
  notes: string | null;
  consumerRating?: number;
  lastOrderAt?: string;
  totalOrders: number;
  totalSpent: number;
}

interface ConsumerRequest {
  id: string;
  consumerId: string;
  consumer: Consumer;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  message: string;
  distanceKm: number;
  createdAt: string;
}

interface NearbyConsumer {
  consumer: Consumer;
  distanceKm: number;
  existingRelationship?: LeaderConsumerRelationship;
}

const LeaderConsumerRelationshipsPage: React.FC = () => {
  const { user: _user } = useAuth();
  const [activeTab, setActiveTab] = useState<'relationships' | 'requests' | 'nearby' | 'analytics'>('relationships');
  const [relationships, setRelationships] = useState<LeaderConsumerRelationship[]>([]);
  const [requests, setRequests] = useState<ConsumerRequest[]>([]);
  const [nearbyConsumers, setNearbyConsumers] = useState<NearbyConsumer[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isRequestModalVisible, setIsRequestModalVisible] = useState(false);
  const [isConsumerModalVisible, setIsConsumerModalVisible] = useState(false);
  const [selectedConsumer, setSelectedConsumer] = useState<NearbyConsumer | null>(null);
  const [selectedRelationship, setSelectedRelationship] = useState<LeaderConsumerRelationship | null>(null);
  const [requestForm] = Form.useForm();
  const [editForm] = Form.useForm();

  // 統計數據
  const [stats, setStats] = useState({
    totalConsumers: 0,
    activeConsumers: 0,
    pendingRequests: 0,
    averageDistance: 0,
    totalRevenue: 0,
    averageRating: 0,
  });

  // 分析數據
  const [analytics, setAnalytics] = useState({
    consumerGrowth: [] as { month: string; count: number }[],
    distanceDistribution: [] as { range: string; count: number }[],
    topConsumers: [] as LeaderConsumerRelationship[],
    categoryPreferences: [] as { category: string; count: number }[],
  });

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'relationships') {
        const response = await api.get('/relationships/leader-consumer/my-relationships');
        setRelationships(response.data);
        
        // 計算統計數據
        const total = response.data.length;
        const active = response.data.filter((r: LeaderConsumerRelationship) => r.status === 'active').length;
        const avgDistance = response.data.length > 0 
          ? response.data.reduce((sum: number, r: LeaderConsumerRelationship) => sum + (r.distanceKm || 0), 0) / response.data.length
          : 0;
        const totalRevenue = response.data.reduce((sum: number, r: LeaderConsumerRelationship) => sum + (r.totalSpent || 0), 0);
        const avgRating = response.data.length > 0 
          ? response.data.reduce((sum: number, r: LeaderConsumerRelationship) => sum + (r.consumerRating || 0), 0) / response.data.length
          : 0;
        
        setStats(prev => ({
          ...prev,
          totalConsumers: total,
          activeConsumers: active,
          averageDistance: avgDistance,
          totalRevenue,
          averageRating: avgRating,
        }));
      } else if (activeTab === 'requests') {
        const response = await api.get('/relationships/leader-consumer/requests');
        setRequests(response.data);
        setStats(prev => ({
          ...prev,
          pendingRequests: response.data.filter((r: ConsumerRequest) => r.status === 'pending').length,
        }));
      } else if (activeTab === 'nearby') {
        const response = await api.get('/relationships/leader-consumer/nearby-consumers', {
          params: { maxDistance: 10 }
        });
        setNearbyConsumers(response.data);
      } else if (activeTab === 'analytics') {
        const response = await api.get('/relationships/leader-consumer/analytics');
        setAnalytics(response.data);
      }
    } catch (error) {
      message.error('載入數據失敗');
      console.error('載入數據失敗:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    // 實現搜索邏輯
    console.log('搜索:', searchText);
  };

  const handleSendRequest = async (consumerId: string, requestMessage?: string) => {
    try {
      await api.post('/relationships/leader-consumer/requests', {
        consumerId,
        message: requestMessage,
      });
      message.success('申請已發送');
      setIsRequestModalVisible(false);
      requestForm.resetFields();
      loadData();
    } catch (error) {
      message.error('發送申請失敗');
      console.error('發送申請失敗:', error);
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    try {
      await api.put(`/relationships/leader-consumer/requests/${requestId}/approve`, {
        notes: '已批准',
      });
      message.success('已批准申請');
      loadData();
    } catch (error) {
      message.error('批准失敗');
      console.error('批准失敗:', error);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      await api.put(`/relationships/leader-consumer/requests/${requestId}/reject`, {
        reason: '已拒絕',
      });
      message.success('已拒絕申請');
      loadData();
    } catch (error) {
      message.error('拒絕失敗');
      console.error('拒絕失敗:', error);
    }
  };

  const handleUpdateRelationship = async (relationshipId: string, data: any) => {
    try {
      await api.put(`/relationships/leader-consumer/relationships/${relationshipId}`, data);
      message.success('已更新關係');
      setIsConsumerModalVisible(false);
      editForm.resetFields();
      loadData();
    } catch (error) {
      message.error('更新失敗');
      console.error('更新失敗:', error);
    }
  };

  const handleSuspendRelationship = async (relationshipId: string) => {
    try {
      await api.put(`/relationships/leader-consumer/relationships/${relationshipId}/suspend`, {
        reason: '暫停關係',
      });
      message.success('已暫停關係');
      loadData();
    } catch (error) {
      message.error('暫停失敗');
      console.error('暫停失敗:', error);
    }
  };

  const handleReactivateRelationship = async (relationshipId: string) => {
    try {
      await api.put(`/relationships/leader-consumer/relationships/${relationshipId}/reactivate`, {
        notes: '重新激活',
      });
      message.success('已重新激活關係');
      loadData();
    } catch (error) {
      message.error('激活失敗');
      console.error('激活失敗:', error);
    }
  };

  const handleTerminateRelationship = async (relationshipId: string) => {
    Modal.confirm({
      title: '確認終止關係',
      content: '確定要終止與此消費者的關係嗎？此操作無法撤銷。',
      okText: '確定',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await api.put(`/relationships/leader-consumer/relationships/${relationshipId}/terminate`, {
            reason: '終止關係',
          });
          message.success('已終止關係');
          loadData();
        } catch (error) {
          message.error('終止失敗');
          console.error('終止失敗:', error);
        }
      },
    });
  };

  const getStatusTag = (status: string, statusDetail?: string) => {
    const statusMap: Record<string, { color: string; text: string; icon: React.ReactNode }> = {
      active: { color: 'success', text: '活躍', icon: <CheckCircleOutlined /> },
      inactive: { color: 'default', text: '非活躍', icon: <CloseCircleOutlined /> },
      pending: { color: 'processing', text: '待審核', icon: <ClockCircleOutlined /> },
      approved: { color: 'success', text: '已批准', icon: <CheckCircleOutlined /> },
      rejected: { color: 'error', text: '已拒絕', icon: <CloseCircleOutlined /> },
      suspended: { color: 'warning', text: '已暫停', icon: <ClockCircleOutlined /> },
      terminated: { color: 'error', text: '已終止', icon: <CloseCircleOutlined /> },
    };

    const statusInfo = statusMap[statusDetail || status];
    if (!statusInfo) return <Tag>未知</Tag>;

    return (
      <Tag color={statusInfo.color} icon={statusInfo.icon}>
        {statusInfo.text}
      </Tag>
    );
  };

  const getConsumerAvatar = (consumer: Consumer) => {
    const name = consumer.consumerProfile?.name || consumer.email;
    return (
      <Avatar 
        style={{ backgroundColor: '#1890ff' }}
        icon={<UserOutlined />}
      >
        {name.charAt(0).toUpperCase()}
      </Avatar>
    );
  };

  const relationshipColumns = [
    {
      title: '消費者',
      dataIndex: 'consumer',
      key: 'consumer',
      render: (consumer: Consumer) => (
        <Space>
          {getConsumerAvatar(consumer)}
          <div>
            <div style={{ fontWeight: 'bold' }}>{consumer.consumerProfile?.name || '未知'}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>
              {consumer.email}
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: '地址',
      dataIndex: ['consumer', 'consumerProfile', 'address'],
      key: 'address',
      render: (address: string) => address || '-',
    },
    {
      title: '距離',
      dataIndex: 'distanceKm',
      key: 'distance',
      render: (distance: number) => (
        <Tag color={distance <= 2 ? 'success' : distance <= 5 ? 'warning' : 'default'}>
          {distance ? `${distance.toFixed(2)} 公里` : '未知'}
        </Tag>
      ),
    },
    {
      title: '評分',
      dataIndex: 'consumerRating',
      key: 'rating',
      render: (rating: number) => (
        rating ? (
          <Space>
            <StarOutlined style={{ color: '#faad14' }} />
            <span>{rating.toFixed(1)}</span>
          </Space>
        ) : '-'
      ),
    },
    {
      title: '訂單統計',
      key: 'orders',
      render: (_: any, record: LeaderConsumerRelationship) => (
        <div>
          <div style={{ fontSize: '12px' }}>總訂單: {record.totalOrders}</div>
          <div style={{ fontSize: '12px', color: '#52c41a' }}>
            總消費: ${record.totalSpent.toFixed(2)}
          </div>
        </div>
      ),
    },
    {
      title: '狀態',
      key: 'status',
      render: (_: any, record: LeaderConsumerRelationship) => (
        <Space>
          {getStatusTag(record.status, record.statusDetail)}
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: LeaderConsumerRelationship) => (
        <Space size="small">
          <Button 
            size="small" 
            icon={<EditOutlined />}
            onClick={() => {
              setSelectedRelationship(record);
              editForm.setFieldsValue({
                notes: record.notes || '',
              });
              setIsConsumerModalVisible(true);
            }}
          >
            編輯
          </Button>
          {record.status === 'active' ? (
            <Button 
              size="small" 
              danger
              onClick={() => handleSuspendRelationship(record.id)}
            >
              暫停
            </Button>
          ) : record.status === 'inactive' ? (
            <Button 
              size="small" 
              type="primary"
              onClick={() => handleReactivateRelationship(record.id)}
            >
              激活
            </Button>
          ) : null}
          <Button 
            size="small" 
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleTerminateRelationship(record.id)}
          >
            終止
          </Button>
        </Space>
      ),
    },
  ];

  const requestColumns = [
    {
      title: '消費者',
      dataIndex: 'consumer',
      key: 'consumer',
      render: (consumer: Consumer) => (
        <Space>
          {getConsumerAvatar(consumer)}
          <div>
            <div style={{ fontWeight: 'bold' }}>{consumer.consumerProfile?.name || '未知'}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>
              {consumer.email}
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: '申請訊息',
      dataIndex: 'message',
      key: 'message',
      render: (text: string) => text || '-',
    },
    {
      title: '距離',
      dataIndex: 'distanceKm',
      key: 'distance',
      render: (distance: number) => (
        <Tag color={distance <= 2 ? 'success' : distance <= 5 ? 'warning' : 'default'}>
          {distance ? `${distance.toFixed(2)} 公里` : '未知'}
        </Tag>
      ),
    },
    {
      title: '申請時間',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleString(),
    },
    {
      title: '狀態',
      key: 'status',
      render: (_: any, record: ConsumerRequest) => getStatusTag(record.status),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: ConsumerRequest) => (
        <Space size="small">
          {record.status === 'pending' && (
            <>
              <Button 
                size="small" 
                type="primary"
                onClick={() => handleApproveRequest(record.id)}
              >
                批准
              </Button>
              <Button 
                size="small" 
                danger
                onClick={() => handleRejectRequest(record.id)}
              >
                拒絕
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  const nearbyColumns = [
    {
      title: '消費者',
      dataIndex: 'consumer',
      key: 'consumer',
      render: (consumer: Consumer) => (
        <Space>
          {getConsumerAvatar(consumer)}
          <div>
            <div style={{ fontWeight: 'bold' }}>{consumer.consumerProfile?.name || '未知'}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>
              {consumer.email}
            </div>
            {consumer.phone && (
              <div style={{ fontSize: '12px', color: '#666' }}>
                <PhoneOutlined /> {consumer.phone}
              </div>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: '地址',
      dataIndex: ['consumer', 'consumerProfile', 'address'],
      key: 'address',
    },
    {
      title: '距離',
      dataIndex: 'distanceKm',
      key: 'distance',
      render: (distance: number) => (
        <Tag color={distance <= 2 ? 'success' : distance <= 5 ? 'warning' : 'default'}>
          {distance.toFixed(2)} 公里
        </Tag>
      ),
    },
    {
      title: '偏好類別',
      dataIndex: ['consumer', 'consumerProfile', 'preferredCategories'],
      key: 'preferences',
      render: (categories: string[]) => (
        categories && categories.length > 0 ? (
          <Space size={[0, 4]} wrap>
            {categories.slice(0, 3).map((cat, index) => (
               <Tag key={index}>{cat}</Tag>
            ))}
             {categories.length > 3 && <Tag>+{categories.length - 3}</Tag>}
          </Space>
        ) : '-'
      ),
    },
    {
      title: '現有關係',
      key: 'existingRelationship',
      render: (_: any, record: NearbyConsumer) => (
        record.existingRelationship ? (
          getStatusTag(record.existingRelationship.status, record.existingRelationship.statusDetail)
        ) : (
          <Tag color="default">無關係</Tag>
        )
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: NearbyConsumer) => (
        <Space size="small">
          {!record.existingRelationship ? (
            <Button 
              size="small" 
              type="primary"
              onClick={() => {
                setSelectedConsumer(record);
                setIsRequestModalVisible(true);
              }}
            >
              申請建立關係
            </Button>
          ) : (
            <Button 
              size="small"
              onClick={() => {
                setSelectedConsumer(record);
                setIsConsumerModalVisible(true);
              }}
            >
              查看詳情
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const renderAnalytics = () => {
    return (
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <Card title="消費者增長趨勢" size="small">
            {analytics.consumerGrowth.length > 0 ? (
              <List
                dataSource={analytics.consumerGrowth}
                renderItem={(item) => (
                  <List.Item>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{item.month}</span>
                        <span>{item.count} 人</span>
                      </div>
                      <Progress 
                        percent={(item.count / Math.max(...analytics.consumerGrowth.map(g => g.count))) * 100}
                        size="small"
                        showInfo={false}
                      />
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '24px', color: '#999' }}>
                暫無數據
              </div>
            )}
          </Card>
        </Col>
        <Col span={12}>
          <Card title="距離分佈" size="small">
            {analytics.distanceDistribution.length > 0 ? (
              <List
                dataSource={analytics.distanceDistribution}
                renderItem={(item) => (
                  <List.Item>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{item.range}</span>
                        <span>{item.count} 人</span>
                      </div>
                      <Progress 
                        percent={(item.count / analytics.distanceDistribution.reduce((sum, d) => sum + d.count, 0)) * 100}
                        size="small"
                        showInfo={false}
                      />
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '24px', color: '#999' }}>
                暫無數據
              </div>
            )}
          </Card>
        </Col>
        <Col span={24}>
          <Card title="頂級消費者" size="small">
            {analytics.topConsumers.length > 0 ? (
              <Table
                dataSource={analytics.topConsumers}
                columns={[
                  {
                    title: '消費者',
                    dataIndex: 'consumer',
                    key: 'consumer',
                    render: (consumer: Consumer) => (
                      <Space>
                        {getConsumerAvatar(consumer)}
                        <div>
                          <div style={{ fontWeight: 'bold' }}>{consumer.consumerProfile?.name || '未知'}</div>
                          <div style={{ fontSize: '12px', color: '#666' }}>{consumer.email}</div>
                        </div>
                      </Space>
                    ),
                  },
                  {
                    title: '總消費',
                    dataIndex: 'totalSpent',
                    key: 'totalSpent',
                    render: (amount: number) => `$${amount.toFixed(2)}`,
                  },
                  {
                    title: '總訂單',
                    dataIndex: 'totalOrders',
                    key: 'totalOrders',
                  },
                  {
                    title: '評分',
                    dataIndex: 'consumerRating',
                    key: 'rating',
                    render: (rating: number) => (
                      rating ? (
                        <Space>
                          <StarOutlined style={{ color: '#faad14' }} />
                          <span>{rating.toFixed(1)}</span>
                        </Space>
                      ) : '-'
                    ),
                  },
                ]}
                pagination={false}
                size="small"
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '24px', color: '#999' }}>
                暫無數據
              </div>
            )}
          </Card>
        </Col>
      </Row>
    );
  };

  return (
    <div className="leader-consumer-relationships-page">
      <Card>
        <Title level={2}>消費者關係管理</Title>
        <Text type="secondary">管理您的消費者關係、申請和附近的消費者</Text>

        {/* 統計卡片 */}
        <Row gutter={16} style={{ marginTop: 24, marginBottom: 24 }}>
          <Col span={4}>
            <Card size="small">
              <Statistic
                title="總消費者數"
                value={stats.totalConsumers}
                prefix={<TeamOutlined />}
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card size="small">
              <Statistic
                title="活躍消費者"
                value={stats.activeConsumers}
                prefix={<CheckCircleOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card size="small">
              <Statistic
                title="待處理申請"
                value={stats.pendingRequests}
                prefix={<ClockCircleOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card size="small">
              <Statistic
                title="平均距離"
                value={stats.averageDistance.toFixed(2)}
                suffix="公里"
                prefix={<EnvironmentOutlined />}
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card size="small">
              <Statistic
                title="總收入"
                value={stats.totalRevenue}
                prefix="$"
                valueStyle={{ color: '#fa8c16' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card size="small">
              <Statistic
                title="平均評分"
                value={stats.averageRating.toFixed(1)}
                prefix={<StarOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
        </Row>

        {/* 標籤頁和搜索 */}
        <div style={{ marginBottom: 16 }}>
          <Space size="large" style={{ marginBottom: 16 }}>
            <Button
              type={activeTab === 'relationships' ? 'primary' : 'default'}
              onClick={() => setActiveTab('relationships')}
            >
              我的關係
            </Button>
            <Button
              type={activeTab === 'requests' ? 'primary' : 'default'}
              onClick={() => setActiveTab('requests')}
            >
              申請管理
            </Button>
            <Button
              type={activeTab === 'nearby' ? 'primary' : 'default'}
              onClick={() => setActiveTab('nearby')}
            >
              附近消費者
            </Button>
            <Button
              type={activeTab === 'analytics' ? 'primary' : 'default'}
              onClick={() => setActiveTab('analytics')}
            >
              分析報告
            </Button>
          </Space>

          <Space style={{ float: 'right' }}>
            <Input
              placeholder="搜索消費者..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 200 }}
            />
            <Select
              placeholder="狀態篩選"
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 120 }}
            >
              <Option value="all">全部</Option>
              <Option value="active">活躍</Option>
              <Option value="inactive">非活躍</Option>
              <Option value="pending">待審核</Option>
            </Select>
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
              搜索
            </Button>
          </Space>
        </div>

        {/* 表格內容 */}
        {activeTab === 'relationships' && (
          <Table
            columns={relationshipColumns}
            dataSource={relationships}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        )}

        {activeTab === 'requests' && (
          <Table
            columns={requestColumns}
            dataSource={requests}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        )}

        {activeTab === 'nearby' && (
          <Table
            columns={nearbyColumns}
            dataSource={nearbyConsumers}
            rowKey={record => record.consumer.id}
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        )}

        {activeTab === 'analytics' && renderAnalytics()}
      </Card>

      {/* 申請建立關係 Modal */}
      <Modal
        title="申請建立關係"
        open={isRequestModalVisible}
        onCancel={() => {
          setIsRequestModalVisible(false);
          requestForm.resetFields();
        }}
        onOk={() => requestForm.submit()}
        okText="發送申請"
        cancelText="取消"
      >
        <Form
          form={requestForm}
          layout="vertical"
          onFinish={(values) => {
            if (selectedConsumer) {
              handleSendRequest(selectedConsumer.consumer.id, values.message);
            }
          }}
        >
          {selectedConsumer && (
            <>
              <Form.Item label="消費者">
                <Input
                  value={selectedConsumer.consumer.consumerProfile?.name || '未知'}
                  disabled
                />
              </Form.Item>
              <Form.Item label="距離">
                <Input
                  value={`${selectedConsumer.distanceKm.toFixed(2)} 公里`}
                  disabled
                />
              </Form.Item>
              <Form.Item label="申請訊息" name="message">
                <Input.TextArea
                  placeholder="請輸入申請訊息（可選）"
                  rows={4}
                />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>

      {/* 消費者詳情 Modal */}
      <Modal
        title="消費者詳情"
        open={isConsumerModalVisible}
        onCancel={() => {
          setIsConsumerModalVisible(false);
          editForm.resetFields();
          setSelectedRelationship(null);
          setSelectedConsumer(null);
        }}
        onOk={() => editForm.submit()}
        okText="保存"
        cancelText="取消"
        width={600}
      >
        {(selectedRelationship || selectedConsumer) && (
          <div>
            <div style={{ marginBottom: 24 }}>
              <Space align="start">
                {getConsumerAvatar(
                  selectedRelationship?.consumer || selectedConsumer?.consumer!
                )}
                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    {selectedRelationship?.consumer.consumerProfile?.name || 
                     selectedConsumer?.consumer.consumerProfile?.name || '未知'}
                  </Title>
                  <Text type="secondary">
                    {selectedRelationship?.consumer.email || 
                     selectedConsumer?.consumer.email}
                  </Text>
                </div>
              </Space>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <Card size="small" title="基本信息">
                  <div className="info-row">
                    <span className="info-label">電話：</span>
                    <span className="info-value">
                      {selectedRelationship?.consumer.phone || 
                       selectedConsumer?.consumer.phone || '-'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">地址：</span>
                    <span className="info-value">
                      {selectedRelationship?.consumer.consumerProfile?.address || 
                       selectedConsumer?.consumer.consumerProfile?.address || '-'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">距離：</span>
                    <span className="info-value">
                      {selectedRelationship?.distanceKm?.toFixed(2) || 
                       selectedConsumer?.distanceKm?.toFixed(2) || '0.00'} 公里
                    </span>
                  </div>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" title="關係信息">
                  {selectedRelationship && (
                    <>
                      <div className="info-row">
                        <span className="info-label">狀態：</span>
                        <span className="info-value">
                          {getStatusTag(selectedRelationship.status, selectedRelationship.statusDetail)}
                        </span>
                      </div>
                      <div className="info-row">
                        <span className="info-label">總訂單：</span>
                        <span className="info-value">{selectedRelationship.totalOrders}</span>
                      </div>
                      <div className="info-row">
                        <span className="info-label">總消費：</span>
                        <span className="info-value">${selectedRelationship.totalSpent.toFixed(2)}</span>
                      </div>
                      <div className="info-row">
                        <span className="info-label">評分：</span>
                        <span className="info-value">
                          {selectedRelationship.consumerRating ? 
                           `★ ${selectedRelationship.consumerRating.toFixed(1)}` : '-'}
                        </span>
                      </div>
                    </>
                  )}
                </Card>
              </Col>
            </Row>

            {selectedRelationship && (
              <Form
                form={editForm}
                layout="vertical"
                style={{ marginTop: 24 }}
                onFinish={(values) => {
                  handleUpdateRelationship(selectedRelationship.id, values);
                }}
              >
                <Form.Item label="備註" name="notes">
                  <Input.TextArea
                    placeholder="輸入備註..."
                    rows={3}
                  />
                </Form.Item>
              </Form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LeaderConsumerRelationshipsPage;