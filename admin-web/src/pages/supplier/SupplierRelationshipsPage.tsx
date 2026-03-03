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
} from 'antd';
import {
  SearchOutlined,

  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,

  TeamOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './SupplierRelationshipsPage.css';

const { Title, Text } = Typography;
const { Option } = Select;

interface B2bRelationship {
  id: string;
  leaderId: string;
  leader: {
    id: string;
    email: string;
    leaderProfile?: {
      name: string;
      area: string;
      rating: number;
    };
  };
  status: 'active' | 'inactive';
  statusDetail: 'pending' | 'approved' | 'rejected' | 'suspended' | 'terminated';
  distanceKm: number;
  approvedAt: string;
  notes: string | null;
}

interface RelationshipRequest {
  id: string;
  leaderId: string;
  leader: {
    id: string;
    email: string;
    leaderProfile?: {
      name: string;
      area: string;
    };
  };
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  requesterRole: 'supplier' | 'leader';
  message: string;
  distanceKm: number;
  createdAt: string;
}

interface NearbyLeader {
  leader: {
    id: string;
    email: string;
    leaderProfile?: {
      name: string;
      area: string;
      rating: number;
      latitude: number;
      longitude: number;
    };
  };
  distanceKm: number;
  existingRelationship?: B2bRelationship;
}

const SupplierRelationshipsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'relationships' | 'requests' | 'nearby'>('relationships');
  const [relationships, setRelationships] = useState<B2bRelationship[]>([]);
  const [requests, setRequests] = useState<RelationshipRequest[]>([]);
  const [nearbyLeaders, setNearbyLeaders] = useState<NearbyLeader[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isRequestModalVisible, setIsRequestModalVisible] = useState(false);
  const [isDistanceModalVisible, setIsDistanceModalVisible] = useState(false);
  const [selectedLeader, setSelectedLeader] = useState<NearbyLeader | null>(null);
  const [requestForm] = Form.useForm();

  // 統計數據
  const [stats, setStats] = useState({
    totalRelationships: 0,
    activeRelationships: 0,
    pendingRequests: 0,
    averageDistance: 0,
  });

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'relationships') {
        const response = await api.get('/b2b/relationships/my-relationships');
        setRelationships(response.data);
        
        // 計算統計數據
        const total = response.data.length;
        const active = response.data.filter((r: B2bRelationship) => r.status === 'active').length;
        const avgDistance = response.data.length > 0 
          ? response.data.reduce((sum: number, r: B2bRelationship) => sum + (r.distanceKm || 0), 0) / response.data.length
          : 0;
        
        setStats(prev => ({
          ...prev,
          totalRelationships: total,
          activeRelationships: active,
          averageDistance: avgDistance,
        }));
      } else if (activeTab === 'requests') {
        const response = await api.get('/b2b/relationships/requests');
        setRequests(response.data);
        setStats(prev => ({
          ...prev,
          pendingRequests: response.data.filter((r: RelationshipRequest) => r.status === 'pending').length,
        }));
      } else if (activeTab === 'nearby') {
        const response = await api.get('/b2b/relationships/nearby-leaders', {
          params: { maxDistance: 50 }
        });
        setNearbyLeaders(response.data);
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

  const handleSendRequest = async (leaderId: string, requestMessage?: string) => {
    try {
      await api.post('/b2b/relationships/requests', {
        leaderId,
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
      await api.put(`/b2b/relationships/requests/${requestId}/approve`, {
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
      await api.put(`/b2b/relationships/requests/${requestId}/reject`, {
        reason: '已拒絕',
      });
      message.success('已拒絕申請');
      loadData();
    } catch (error) {
      message.error('拒絕失敗');
      console.error('拒絕失敗:', error);
    }
  };

  const handleSuspendRelationship = async (relationshipId: string) => {
    try {
      await api.put(`/b2b/relationships/relationships/${relationshipId}/suspend`, {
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
      await api.put(`/b2b/relationships/relationships/${relationshipId}/reactivate`, {
        notes: '重新激活',
      });
      message.success('已重新激活關係');
      loadData();
    } catch (error) {
      message.error('激活失敗');
      console.error('激活失敗:', error);
    }
  };

  const handleCheckDistance = async (supplierId: string, leaderId: string) => {
    try {
      const response = await api.get(`/b2b/relationships/check-distance/${supplierId}/${leaderId}`);
      message.info(`距離: ${response.data.distanceKm.toFixed(2)} 公里`);
    } catch (error) {
      message.error('檢查距離失敗');
      console.error('檢查距離失敗:', error);
    }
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

  const relationshipColumns = [
    {
      title: '團購主',
      dataIndex: ['leader', 'leaderProfile', 'name'],
      key: 'leaderName',
      render: (text: string, record: B2bRelationship) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{text || '未知'}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.leader.email}
          </div>
        </div>
      ),
    },
    {
      title: '地區',
      dataIndex: ['leader', 'leaderProfile', 'area'],
      key: 'area',
    },
    {
      title: '距離',
      dataIndex: 'distanceKm',
      key: 'distance',
      render: (distance: number) => (
        <Tooltip title="點擊檢查距離">
          <Button 
            type="link" 
            onClick={() => handleCheckDistance(user?.id || '', relationships.find(r => r.distanceKm === distance)?.leaderId || '')}
          >
            {distance ? `${distance.toFixed(2)} 公里` : '未知'}
          </Button>
        </Tooltip>
      ),
    },
    {
      title: '狀態',
      key: 'status',
      render: (_: any, record: B2bRelationship) => (
        <Space>
          {getStatusTag(record.status, record.statusDetail)}
          {record.statusDetail === 'approved' && (
            <Tag color="blue">已批准</Tag>
          )}
        </Space>
      ),
    },
    {
      title: '批准時間',
      dataIndex: 'approvedAt',
      key: 'approvedAt',
      render: (date: string) => date ? new Date(date).toLocaleDateString() : '-',
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: B2bRelationship) => (
        <Space size="small">
          {record.status === 'active' ? (
            <Button 
              size="small" 
              danger
              onClick={() => handleSuspendRelationship(record.id)}
            >
              暫停
            </Button>
          ) : (
            <Button 
              size="small" 
              type="primary"
              onClick={() => handleReactivateRelationship(record.id)}
            >
              激活
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const requestColumns = [
    {
      title: '團購主',
      dataIndex: ['leader', 'leaderProfile', 'name'],
      key: 'leaderName',
      render: (text: string, record: RelationshipRequest) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{text || '未知'}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.leader.email}
          </div>
        </div>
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
      render: (distance: number) => distance ? `${distance.toFixed(2)} 公里` : '未知',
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
      render: (_: any, record: RelationshipRequest) => getStatusTag(record.status),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: RelationshipRequest) => (
        <Space size="small">
          {record.status === 'pending' && record.requesterRole === 'leader' && (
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
      title: '團購主',
      dataIndex: ['leader', 'leaderProfile', 'name'],
      key: 'leaderName',
      render: (text: string, record: NearbyLeader) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{text || '未知'}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.leader.email}
          </div>
          {record.leader.leaderProfile?.rating && (
            <div style={{ fontSize: '12px', color: '#faad14' }}>
              ★ {record.leader.leaderProfile.rating.toFixed(1)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: '地區',
      dataIndex: ['leader', 'leaderProfile', 'area'],
      key: 'area',
    },
    {
      title: '距離',
      dataIndex: 'distanceKm',
      key: 'distance',
      render: (distance: number) => (
        <Tag color={distance <= 5 ? 'success' : distance <= 20 ? 'warning' : 'default'}>
          {distance.toFixed(2)} 公里
        </Tag>
      ),
    },
    {
      title: '現有關係',
      key: 'existingRelationship',
      render: (_: any, record: NearbyLeader) => (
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
      render: (_: any, record: NearbyLeader) => (
        <Space size="small">
          {!record.existingRelationship ? (
            <Button 
              size="small" 
              type="primary"
              onClick={() => {
                setSelectedLeader(record);
                setIsRequestModalVisible(true);
              }}
            >
              申請建立關係
            </Button>
          ) : (
            <Button 
              size="small" 
              onClick={() => {
                setSelectedLeader(record);
                setIsDistanceModalVisible(true);
              }}
            >
              查看詳情
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="supplier-relationships-page">
      <Card>
        <Title level={2}>關係管理</Title>
        <Text type="secondary">管理您的團購主關係、申請和附近的團購主</Text>

        {/* 統計卡片 */}
        <Row gutter={16} style={{ marginTop: 24, marginBottom: 24 }}>
          <Col span={6}>
            <Card size="small">
              <Statistic
                title="總關係數"
                value={stats.totalRelationships}
                prefix={<TeamOutlined />}
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic
                title="活躍關係"
                value={stats.activeRelationships}
                prefix={<CheckCircleOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic
                title="待處理申請"
                value={stats.pendingRequests}
                prefix={<ClockCircleOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
          <Col span={6}>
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
              附近團購主
            </Button>
          </Space>

          <Space style={{ float: 'right' }}>
            <Input
              placeholder="搜索..."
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
            dataSource={nearbyLeaders}
            rowKey={record => record.leader.id}
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        )}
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
            if (selectedLeader) {
              handleSendRequest(selectedLeader.leader.id, values.message);
            }
          }}
        >
          {selectedLeader && (
            <>
              <Form.Item label="團購主">
                <Input
                  value={selectedLeader.leader.leaderProfile?.name || '未知'}
                  disabled
                />
              </Form.Item>
              <Form.Item label="距離">
                <Input
                  value={`${selectedLeader.distanceKm.toFixed(2)} 公里`}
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

      {/* 距離詳情 Modal */}
      <Modal
        title="距離詳情"
        open={isDistanceModalVisible}
        onCancel={() => setIsDistanceModalVisible(false)}
        footer={null}
      >
        {selectedLeader && (
          <div>
            <p><strong>團購主：</strong>{selectedLeader.leader.leaderProfile?.name || '未知'}</p>
            <p><strong>距離：</strong>{selectedLeader.distanceKm.toFixed(2)} 公里</p>
            <p><strong>地區：</strong>{selectedLeader.leader.leaderProfile?.area || '未知'}</p>
            {selectedLeader.leader.leaderProfile?.rating && (
              <p><strong>評分：</strong>★ {selectedLeader.leader.leaderProfile.rating.toFixed(1)}</p>
            )}
            <div style={{ marginTop: 16 }}>
              <Progress
                percent={Math.min(100, (selectedLeader.distanceKm / 50) * 100)}
                status={selectedLeader.distanceKm <= 5 ? 'success' : selectedLeader.distanceKm <= 20 ? 'normal' : 'exception'}
                format={() => `${selectedLeader.distanceKm.toFixed(2)} 公里`}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                {selectedLeader.distanceKm <= 5 ? '✓ 在5公里範圍內' : 
                 selectedLeader.distanceKm <= 20 ? '⚠️ 在20公里範圍內' : 
                 '✗ 超過20公里'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SupplierRelationshipsPage;