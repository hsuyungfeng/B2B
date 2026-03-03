import { useState, useEffect } from 'react';
import { Layout, Menu, Dropdown, Badge, Tooltip } from 'antd';
import {
  DashboardOutlined,
  ShoppingOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  LogoutOutlined,
  BellOutlined,
  ShopOutlined,
  TeamOutlined,
  SettingOutlined,
  DollarOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationsApi } from '../services/api';

const { Header, Sider, Content } = Layout;

const roleMenus: Record<string, { key: string; icon: React.ReactNode; label: string }[]> = {
  super_admin: [
    { key: '/', icon: <DashboardOutlined />, label: '儀表板' },
    { key: '/users', icon: <TeamOutlined />, label: '用戶管理' },
    { key: '/settlement', icon: <DollarOutlined />, label: '結算管理' },
    { key: '/settings', icon: <SettingOutlined />, label: '平台設定' },
  ],
  supplier: [
    { key: '/', icon: <DashboardOutlined />, label: '儀表板' },
    { key: '/products', icon: <ShoppingOutlined />, label: '商品管理' },
    { key: '/orders', icon: <ShoppingCartOutlined />, label: '訂單管理' },
    { key: '/payments', icon: <DollarOutlined />, label: '收款紀錄' },
    { key: '/supplier-settlement', icon: <DollarOutlined />, label: '結算資訊' },
    { key: '/profile', icon: <UserOutlined />, label: '個人資料' },
  ],
  leader: [
    { key: '/', icon: <DashboardOutlined />, label: '儀表板' },
    { key: '/b2b-purchase', icon: <ShoppingOutlined />, label: 'B2B 採購' },
    { key: '/b2c-products', icon: <ShopOutlined />, label: 'B2C 商品' },
    { key: '/leader-orders', icon: <ShoppingCartOutlined />, label: '訂單管理' },
    { key: '/pickup-points', icon: <EnvironmentOutlined />, label: '取貨點' },
    { key: '/leader-profile', icon: <UserOutlined />, label: '個人資料' },
  ],
};

const roleColors: Record<string, string> = {
  super_admin: '#8b5cf6',
  supplier: '#10b981',
  leader: '#f59e0b',
};

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const { data } = await notificationsApi.unreadCount();
      setUnreadCount(data.count);
    } catch {
      // 忽略錯誤
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const menuItems = roleMenus[user?.role || 'supplier'] || [];
  const roleTitles: Record<string, string> = {
    supplier: '供應商',
    leader: '團購主',
    super_admin: '總管理員',
    consumer: '消費者',
  };
  const currentRoleTitle = roleTitles[user?.role || ''] || '';
  const roleColor = roleColors[user?.role || 'supplier'];

  const userMenu = {
    items: [
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '登出',
        onClick: () => {
          logout();
          navigate('/login');
        },
      },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        width={260} 
        style={{ 
          background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 100,
          borderRight: '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        }}
      >
        <div style={{
          height: 72,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          position: 'relative',
          overflow: 'hidden',
          background: 'rgba(15, 23, 42, 0.5)',
        }}>
          <div style={{
            position: 'absolute',
            top: -20,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 120,
            height: 60,
            background: 'radial-gradient(ellipse, rgba(139, 92, 246, 0.4) 0%, transparent 70%)',
            filter: 'blur(20px)',
            animation: 'pulse 4s ease-in-out infinite',
          }} />
          <div style={{
            fontSize: 24,
            fontWeight: 800,
            color: '#fff',
            letterSpacing: '2px',
            position: 'relative',
            zIndex: 1,
            textShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
          }}>
            <span style={{ 
              color: '#8b5cf6',
              background: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>B</span>2BC
          </div>
          <div style={{
            fontSize: 10,
            color: '#94a3b8',
            letterSpacing: '1px',
            marginTop: 2,
            fontWeight: 500,
            textTransform: 'uppercase',
          }}>
            管理系統
          </div>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ 
            background: 'transparent',
            marginTop: 16,
            borderRight: 'none',
            padding: '0 12px',
          }}
        />
      </Sider>
      <Layout style={{ marginLeft: 260 }}>
        <Header style={{
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(12px)',
          padding: '0 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
          position: 'sticky',
          top: 0,
          zIndex: 99,
          height: 72,
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        }}>
           <div style={{ 
             display: 'flex', 
             alignItems: 'center', 
             gap: 16 
           }}>
             <div style={{
               width: 4,
               height: 32,
               background: roleColor || '#8b5cf6',
               borderRadius: 2,
               boxShadow: `0 0 8px ${roleColor || '#8b5cf6'}40`,
             }} />
             <div>
               <div style={{ 
                 fontSize: 18, 
                 fontWeight: 700, 
                 color: '#1e293b',
                 letterSpacing: '0.5px',
               }}>
                 {currentRoleTitle} 後台
               </div>
               <div style={{ 
                 fontSize: 12, 
                 color: '#64748b',
                 fontWeight: 500,
               }}>
                 歡迎回來，{user?.email?.split('@')[0]}
               </div>
             </div>
           </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
             <Tooltip title="通知">
               <Badge 
                 count={unreadCount} 
                 size="small"
                 style={{ 
                   boxShadow: '0 0 0 2px #fff',
                 }}
               >
                 <div style={{
                   width: 40,
                   height: 40,
                   borderRadius: 10,
                   background: 'rgba(139, 92, 246, 0.1)',
                   display: 'flex',
                   alignItems: 'center',
                   justifyContent: 'center',
                   cursor: 'pointer',
                   transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                   border: '1px solid rgba(139, 92, 246, 0.2)',
                 }}
                 onClick={() => navigate('/notifications')}
                 onMouseEnter={(e) => {
                   e.currentTarget.style.background = 'rgba(139, 92, 246, 0.2)';
                   e.currentTarget.style.transform = 'scale(1.1)';
                   e.currentTarget.style.boxShadow = '0 4px 12px rgba(139, 92, 246, 0.3)';
                 }}
                 onMouseLeave={(e) => {
                   e.currentTarget.style.background = 'rgba(139, 92, 246, 0.1)';
                   e.currentTarget.style.transform = 'scale(1)';
                   e.currentTarget.style.boxShadow = 'none';
                 }}
                 >
                   <BellOutlined style={{ 
                     fontSize: 20, 
                     color: '#8b5cf6',
                     transition: 'all 0.3s',
                   }} />
                 </div>
               </Badge>
             </Tooltip>
            <Dropdown menu={userMenu} placement="bottomRight">
              <div style={{ 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10,
                padding: '6px 12px',
                borderRadius: 8,
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f1f5f9';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
              >
               <div style={{
                 width: 36,
                 height: 36,
                 borderRadius: 10,
                 background: `linear-gradient(135deg, ${roleColor || '#8b5cf6'} 0%, ${roleColor ? '#7c3aed' : '#6366f1'} 100%)`,
                 display: 'flex',
                 alignItems: 'center',
                 justifyContent: 'center',
                 boxShadow: `0 4px 12px ${roleColor || '#8b5cf6'}40`,
                 transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
               }}>
                 <UserOutlined style={{ 
                   color: '#fff', 
                   fontSize: 16,
                   transition: 'all 0.3s',
                 }} />
               </div>
                 <span style={{ 
                   color: '#1e293b', 
                   fontWeight: 600, 
                   fontSize: 14,
                   transition: 'all 0.3s',
                 }}>
                   {user?.email?.split('@')[0]}
                 </span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ 
          margin: 24, 
          padding: 24, 
          background: '#f8fafc', 
          borderRadius: 20, 
          minHeight: 'calc(100vh - 120px)',
          backgroundImage: `
            linear-gradient(rgba(0,0,0,0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.02) 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
          border: '1px solid rgba(0, 0, 0, 0.04)',
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: 'linear-gradient(90deg, #8b5cf6, #7c3aed, #6366f1)',
            borderRadius: '20px 20px 0 0',
          }} />
          <div style={{ 
            animation: 'fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
            position: 'relative',
            zIndex: 1,
          }}>
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
