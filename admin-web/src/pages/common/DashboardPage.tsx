import { useEffect, useState } from 'react';
import { Card, Row, Col, Typography } from 'antd';
import { 
  ShoppingCartOutlined, 
  DollarOutlined, 
  UserOutlined, 
  ShopOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  TeamOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { b2bOrdersApi, b2cOrdersApi, bonusApi, feesApi, usersApi } from '../../services/api';
import GroupPurchaseProgressComponent from '../../components/business/GroupPurchaseProgress';

const { Title, Text } = Typography;

interface StatCardProps {
  title: string;
  value: number | string;
  prefix?: React.ReactNode;
  suffix?: string;
  precision?: number;
  color: string;
  index: number;
  trend?: 'up' | 'down';
}

function StatCard({ title, value, prefix, suffix, precision, color, index, trend }: StatCardProps) {
  return (
    <Card
      style={{
        borderRadius: 16,
        border: 'none',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        position: 'relative',
        overflow: 'hidden',
        animation: 'fadeInUp 0.4s ease-out forwards',
        animationDelay: `${index * 0.1}s`,
        opacity: 0,
      }}
    >
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 4,
        background: `linear-gradient(90deg, ${color}, ${color}99)`,
      }} />
      <div style={{
        position: 'absolute',
        top: 16,
        right: 16,
        width: 48,
        height: 48,
        borderRadius: 12,
        background: `${color}15`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <span style={{ fontSize: 22, color }}>{prefix}</span>
      </div>
      <div style={{ marginBottom: 8 }}>
        <Text style={{ color: '#64748b', fontSize: 13 }}>{title}</Text>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ 
          fontSize: 28, 
          fontWeight: 700, 
          color: '#1e293b',
          fontFamily: '"Noto Sans TC", sans-serif',
        }}>
          {typeof value === 'number' ? value.toLocaleString() : value}
          {precision !== undefined && typeof value === 'number' && `.${String(value).split('.')[1] || '0'}`}
        </span>
        {suffix && <Text style={{ color: '#94a3b8', fontSize: 14 }}>{suffix}</Text>}
      </div>
      {trend && (
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
          {trend === 'up' ? (
            <ArrowUpOutlined style={{ color: '#10b981', fontSize: 12 }} />
          ) : (
            <ArrowDownOutlined style={{ color: '#ef4444', fontSize: 12 }} />
          )}
          <Text style={{ color: trend === 'up' ? '#10b981' : '#ef4444', fontSize: 12 }}>
            較上週 {trend === 'up' ? '增加' : '減少'} 12%
          </Text>
        </div>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({});
  const navigate = useNavigate();

  useEffect(() => {
    loadStats();
  }, [user?.role]);

  const loadStats = async () => {
    try {
      if (user?.role === 'super_admin') {
        const [users, b2bOrders, b2cOrders] = await Promise.all([
          usersApi.getAll(),
          b2bOrdersApi.list(),
          b2cOrdersApi.list(),
        ]);
        const allUsers = users.data || [];
        setStats({
          totalUsers: allUsers.length,
          suppliers: allUsers.filter((u: any) => u.role === 'supplier').length,
          leaders: allUsers.filter((u: any) => u.role === 'leader').length,
          consumers: allUsers.filter((u: any) => u.role === 'consumer').length,
          b2bOrders: b2bOrders.data?.length || 0,
          b2cOrders: b2cOrders.data?.length || 0,
          totalOrders: (b2bOrders.data?.length || 0) + (b2cOrders.data?.length || 0),
        });
      } else if (user?.role === 'supplier') {
        const [orders, fees] = await Promise.all([
          b2bOrdersApi.supplierOrders(),
          feesApi.myFees(),
        ]);
        const completed = orders.data.filter((o: any) => o.status === 'completed');
        setStats({
          totalOrders: orders.data.length,
          completedOrders: completed.length,
          totalAmount: completed.reduce((sum: number, o: any) => sum + Number(o.finalPrice || 0), 0),
          unpaidFees: fees.data.filter((f: any) => f.status === 'unpaid').length,
        });
      } else if (user?.role === 'leader') {
        const [b2bOrders, b2cOrders, bonus] = await Promise.all([
          b2bOrdersApi.myOrders(),
          b2cOrdersApi.leaderOrders(),
          bonusApi.myBalance(),
        ]);
        setStats({
          b2bOrders: b2bOrders.data.length,
          b2cOrders: b2cOrders.data.length,
          totalOrders: b2bOrders.data.length + b2cOrders.data.length,
          bonusBalance: bonus.data.balance,
        });
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleQuickLinkClick = (linkType: string) => {
    switch (linkType) {
      case 'supplier':
        navigate('/products');
        break;
      case 'leader':
        navigate('/b2b-purchase');
        break;
      case 'consumer':
        navigate('/consumer');
        break;
      case 'settings':
        navigate('/settings');
        break;
      case 'add-user':
        navigate('/users');
        break;
      case 'user-management':
        navigate('/users');
        break;
      case 'finance':
        navigate('/settlement');
        break;
      case 'system-settings':
        navigate('/settings');
        break;
    }
  };

  const roleTitles: Record<string, string> = {
    super_admin: '總管理員',
    supplier: '供應商',
    leader: '團購主',
  };

  return (
    <div>
      <div style={{ 
        marginBottom: 24,
        animation: 'fadeInUp 0.4s ease-out forwards',
      }}>
        <Title level={2} style={{ 
          margin: 0, 
          color: '#1e293b',
          fontWeight: 700,
        }}>
          歡迎回來，{roleTitles[user?.role || ''] || user?.email}
        </Title>
        <Text style={{ color: '#64748b', fontSize: 14 }}>
          這裡是您的 {roleTitles[user?.role || '']}儀表板，讓您快速掌握營運狀況
        </Text>
      </div>

      <Row gutter={[20, 20]}>
        {user?.role === 'super_admin' && (
          <>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="總用戶數"
                value={stats.totalUsers || 0}
                prefix={<TeamOutlined />}
                color="#8b5cf6"
                index={0}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="供應商"
                value={stats.suppliers || 0}
                prefix={<ShopOutlined />}
                color="#10b981"
                index={1}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="團購主"
                value={stats.leaders || 0}
                prefix={<UserOutlined />}
                color="#f59e0b"
                index={2}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="消費者"
                value={stats.consumers || 0}
                prefix={<UserOutlined />}
                color="#3b82f6"
                index={3}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="B2B 訂單"
                value={stats.b2bOrders || 0}
                prefix={<ShoppingCartOutlined />}
                color="#ec4899"
                index={4}
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="B2C 訂單"
                value={stats.b2cOrders || 0}
                prefix={<ShopOutlined />}
                color="#06b6d4"
                index={5}
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="總訂單"
                value={stats.totalOrders || 0}
                prefix={<DollarOutlined />}
                color="#8b5cf6"
                index={6}
              />
            </Col>
          </>
        )}
        {user?.role === 'supplier' && (
          <>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="總訂單"
                value={stats.totalOrders || 0}
                prefix={<ShoppingCartOutlined />}
                color="#8b5cf6"
                index={0}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="已完成"
                value={stats.completedOrders || 0}
                prefix={<ShopOutlined />}
                color="#10b981"
                index={1}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="總營收"
                value={stats.totalAmount || 0}
                prefix={<DollarOutlined />}
                suffix="NT$"
                precision={2}
                color="#f59e0b"
                index={2}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="未繳費用"
                value={stats.unpaidFees || 0}
                prefix={<UserOutlined />}
                color="#ef4444"
                index={3}
              />
            </Col>
          </>
        )}
        {user?.role === 'leader' && (
          <>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="B2B 採購"
                value={stats.b2bOrders || 0}
                prefix={<ShoppingCartOutlined />}
                color="#8b5cf6"
                index={0}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="B2C 銷售"
                value={stats.b2cOrders || 0}
                prefix={<ShopOutlined />}
                color="#10b981"
                index={1}
                trend="up"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="總訂單"
                value={stats.totalOrders || 0}
                prefix={<UserOutlined />}
                color="#f59e0b"
                index={2}
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard
                title="購物金餘額"
                value={stats.bonusBalance || 0}
                prefix={<DollarOutlined />}
                suffix="NT$"
                precision={2}
                color="#3b82f6"
                index={3}
              />
            </Col>
          </>
        )}
      </Row>

      {/* Group Purchase Progress - Only for Super Admin */}
      {user?.role === 'super_admin' && (
        <Row gutter={[20, 20]} style={{ marginTop: 24 }}>
          <Col xs={24}>
            <GroupPurchaseProgressComponent showTitle={true} />
          </Col>
        </Row>
      )}

      {/* Quick Actions */}
      <Row gutter={[20, 20]} style={{ marginTop: 24 }}>
        {user?.role === 'super_admin' && (
          <>
            <Col xs={24} lg={16}>
              <Card
                title={
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>
                    📊 平台概覽
                  </span>
                }
                style={{
                  borderRadius: 16,
                  border: 'none',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  animation: 'fadeInUp 0.4s ease-out forwards',
                  animationDelay: '0.4s',
                  opacity: 0,
                }}
              >
                <Row gutter={[16, 16]}>
                  <Col xs={24} md={12}>
                    <div 
                      style={{
                        padding: 24,
                        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
                        borderRadius: 12,
                        border: '1px solid rgba(16, 185, 129, 0.2)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onClick={() => handleQuickLinkClick('supplier')}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 48,
                          height: 48,
                          borderRadius: 12,
                          background: '#10b981',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <ShopOutlined style={{ fontSize: 24, color: '#fff' }} />
                        </div>
                        <div>
                          <div style={{ fontSize: 18, fontWeight: 600, color: '#1e293b' }}>供應商後台</div>
                          <Text style={{ color: '#64748b', fontSize: 12 }}>管理供應商商品與訂單</Text>
                        </div>
                      </div>
                    </div>
                  </Col>
                  <Col xs={24} md={12}>
                    <div 
                      style={{
                        padding: 24,
                        background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)',
                        borderRadius: 12,
                        border: '1px solid rgba(245, 158, 11, 0.2)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onClick={() => handleQuickLinkClick('leader')}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(245, 158, 11, 0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 48,
                          height: 48,
                          borderRadius: 12,
                          background: '#f59e0b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <TeamOutlined style={{ fontSize: 24, color: '#fff' }} />
                        </div>
                        <div>
                          <div style={{ fontSize: 18, fontWeight: 600, color: '#1e293b' }}>團購主後台</div>
                          <Text style={{ color: '#64748b', fontSize: 12 }}>管理團購主採購與銷售</Text>
                        </div>
                      </div>
                    </div>
                  </Col>
                  <Col xs={24} md={12}>
                    <div 
                      style={{
                        padding: 24,
                        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
                        borderRadius: 12,
                        border: '1px solid rgba(59, 130, 246, 0.2)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onClick={() => handleQuickLinkClick('consumer')}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 48,
                          height: 48,
                          borderRadius: 12,
                          background: '#3b82f6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <UserOutlined style={{ fontSize: 24, color: '#fff' }} />
                        </div>
                        <div>
                          <div style={{ fontSize: 18, fontWeight: 600, color: '#1e293b' }}>消費者頁面</div>
                          <Text style={{ color: '#64748b', fontSize: 12 }}>查看消費者商店</Text>
                        </div>
                      </div>
                    </div>
                  </Col>
                  <Col xs={24} md={12}>
                    <div 
                      style={{
                        padding: 24,
                        background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)',
                        borderRadius: 12,
                        border: '1px solid rgba(139, 92, 246, 0.2)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onClick={() => handleQuickLinkClick('settings')}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(139, 92, 246, 0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 48,
                          height: 48,
                          borderRadius: 12,
                          background: '#8b5cf6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <SettingOutlined style={{ fontSize: 24, color: '#fff' }} />
                        </div>
                        <div>
                          <div style={{ fontSize: 18, fontWeight: 600, color: '#1e293b' }}>平台設定</div>
                          <Text style={{ color: '#64748b', fontSize: 12 }}>系統配置與管理</Text>
                        </div>
                      </div>
                    </div>
                  </Col>
                </Row>
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card
                title={
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>
                    ⚡ 快速操作
                  </span>
                }
                style={{
                  borderRadius: 16,
                  border: 'none',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  animation: 'fadeInUp 0.4s ease-out forwards',
                  animationDelay: '0.5s',
                  opacity: 0,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div 
                    style={{
                      padding: '12px 16px',
                      background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)',
                      borderRadius: 10,
                      border: '1px solid rgba(139, 92, 246, 0.2)',
                      color: '#8b5cf6',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                    onClick={() => handleQuickLinkClick('add-user')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(139, 92, 246, 0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    + 新增用戶
                  </div>
                  <div 
                    style={{
                      padding: '12px 16px',
                      background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
                      borderRadius: 10,
                      border: '1px solid rgba(16, 185, 129, 0.2)',
                      color: '#10b981',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                    onClick={() => handleQuickLinkClick('user-management')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(16, 185, 129, 0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    📋 用戶管理
                  </div>
                  <div 
                    style={{
                      padding: '12px 16px',
                      background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)',
                      borderRadius: 10,
                      border: '1px solid rgba(245, 158, 11, 0.2)',
                      color: '#f59e0b',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                    onClick={() => handleQuickLinkClick('finance')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(245, 158, 11, 0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    💰 財務結算
                  </div>
                  <div 
                    style={{
                      padding: '12px 16px',
                      background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
                      borderRadius: 10,
                      border: '1px solid rgba(59, 130, 246, 0.2)',
                      color: '#3b82f6',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                    onClick={() => handleQuickLinkClick('system-settings')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(59, 130, 246, 0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    ⚙️ 系統設定
                  </div>
                </div>
              </Card>
            </Col>
          </>
        )}
        {user?.role === 'supplier' && (
          <>
            <Col xs={24} lg={16}>
              <Card
                title={
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>
                    📊 營運概覽
                  </span>
                }
                style={{
                  borderRadius: 16,
                  border: 'none',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  animation: 'fadeInUp 0.4s ease-out forwards',
                  animationDelay: '0.4s',
                  opacity: 0,
                }}
              >
                <div style={{
                  padding: '40px 20px',
                  textAlign: 'center',
                  background: '#f8fafc',
                  borderRadius: 12,
                  border: '1px dashed #e2e8f0',
                }}>
                  <Text style={{ color: '#94a3b8', fontSize: 14 }}>
                    📈 圖表模組開發中敬請期待...
                  </Text>
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card
                title={
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>
                    ⚡ 快速操作
                  </span>
                }
                style={{
                  borderRadius: 16,
                  border: 'none',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  animation: 'fadeInUp 0.4s ease-out forwards',
                  animationDelay: '0.5s',
                  opacity: 0,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{
                    padding: '12px 16px',
                    background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)',
                    borderRadius: 10,
                    border: '1px solid rgba(139, 92, 246, 0.2)',
                    color: '#8b5cf6',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>
                    + 新增商品
                  </div>
                  <div style={{
                    padding: '12px 16px',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
                    borderRadius: 10,
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                    color: '#10b981',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>
                    📋 查看訂單
                  </div>
                  <div style={{
                    padding: '12px 16px',
                    background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)',
                    borderRadius: 10,
                    border: '1px solid rgba(245, 158, 11, 0.2)',
                    color: '#f59e0b',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>
                    💰 財務結算
                  </div>
                </div>
              </Card>
            </Col>
          </>
        )}
        {user?.role === 'leader' && (
          <>
            <Col xs={24} lg={16}>
              <Card
                title={
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>
                    📊 營運概覽
                  </span>
                }
                style={{
                  borderRadius: 16,
                  border: 'none',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  animation: 'fadeInUp 0.4s ease-out forwards',
                  animationDelay: '0.4s',
                  opacity: 0,
                }}
              >
                <div style={{
                  padding: '40px 20px',
                  textAlign: 'center',
                  background: '#f8fafc',
                  borderRadius: 12,
                  border: '1px dashed #e2e8f0',
                }}>
                  <Text style={{ color: '#94a3b8', fontSize: 14 }}>
                    📈 圖表模組開發中敬請期待...
                  </Text>
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card
                title={
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>
                    ⚡ 快速操作
                  </span>
                }
                style={{
                  borderRadius: 16,
                  border: 'none',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  animation: 'fadeInUp 0.4s ease-out forwards',
                  animationDelay: '0.5s',
                  opacity: 0,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{
                    padding: '12px 16px',
                    background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)',
                    borderRadius: 10,
                    border: '1px solid rgba(139, 92, 246, 0.2)',
                    color: '#8b5cf6',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>
                    + B2B 採購
                  </div>
                  <div style={{
                    padding: '12px 16px',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
                    borderRadius: 10,
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                    color: '#10b981',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>
                    📋 查看訂單
                  </div>
                  <div style={{
                    padding: '12px 16px',
                    background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)',
                    borderRadius: 10,
                    border: '1px solid rgba(245, 158, 11, 0.2)',
                    color: '#f59e0b',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>
                    📍 取貨點管理
                  </div>
                </div>
              </Card>
            </Col>
          </>
        )}
      </Row>
    </div>
  );
}