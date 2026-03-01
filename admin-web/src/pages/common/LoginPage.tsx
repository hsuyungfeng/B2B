import { useState } from 'react';
import { Form, Input, Button, Card, message, Typography } from 'antd';
import { UserOutlined, LockOutlined, SafetyOutlined } from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const { Title, Text } = Typography;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      await login(values.email, values.password);
      message.success('登入成功');
      navigate('/');
    } catch {
      message.error('登入失敗，請檢查帳號密碼');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: `
        radial-gradient(ellipse at 20% 20%, rgba(139, 92, 246, 0.2) 0%, transparent 50%),
        radial-gradient(ellipse at 80% 80%, rgba(99, 102, 241, 0.15) 0%, transparent 50%),
        radial-gradient(ellipse at 50% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 60%),
        linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)
      `,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative elements */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '5%',
        width: 400,
        height: 400,
        background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
        filter: 'blur(80px)',
        animation: 'float 8s ease-in-out infinite',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '10%',
        right: '5%',
        width: 300,
        height: 300,
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.12) 0%, transparent 70%)',
        filter: 'blur(60px)',
        animation: 'float 6s ease-in-out infinite reverse',
      }} />
      
      {/* Grid pattern overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `
          linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
        `,
        backgroundSize: '50px 50px',
      }} />

      <Card
        style={{
          width: 440,
          background: 'rgba(255, 255, 255, 0.03)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 24,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          position: 'relative',
          zIndex: 1,
        }}
        styles={{ body: { padding: '40px' } }}
      >
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 64,
            height: 64,
            borderRadius: 16,
            background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
            marginBottom: 16,
            boxShadow: '0 8px 20px rgba(139, 92, 246, 0.4)',
          }}>
            <SafetyOutlined style={{ fontSize: 28, color: '#fff' }} />
          </div>
          <Title level={2} style={{ 
            margin: 0, 
            color: '#fff',
            fontWeight: 700,
            letterSpacing: '2px',
          }}>
            <span style={{ color: '#8b5cf6' }}>B</span>2BC
          </Title>
          <Text style={{ color: '#94a3b8', fontSize: 14 }}>
            管理系統登入
          </Text>
        </div>

        <Form 
          name="login" 
          onFinish={onFinish} 
          size="large"
          initialValues={{ email: 'admin@b2bc.com', password: 'newpass123' }}
        >
          <Form.Item
            name="email"
            rules={[{ required: true, message: '請輸入 Email' }]}
            style={{ marginBottom: 20 }}
          >
            <Input 
              prefix={<UserOutlined style={{ color: '#8b5cf6' }} />} 
              placeholder="Email"
              style={{
                borderRadius: 12,
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#fff',
              }}
            />
          </Form.Item>
          <Form.Item
            name="password"
            rules={[{ required: true, message: '請輸入密碼' }]}
            style={{ marginBottom: 28 }}
          >
            <Input.Password 
              prefix={<LockOutlined style={{ color: '#8b5cf6' }} />} 
              placeholder="密碼"
              style={{
                borderRadius: 12,
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#fff',
              }}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={loading} 
              block
              style={{
                height: 48,
                borderRadius: 12,
                fontSize: 16,
                fontWeight: 600,
                background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
                border: 'none',
                boxShadow: '0 4px 14px rgba(139, 92, 246, 0.4)',
                transition: 'all 0.3s ease',
              }}
            >
              登入
            </Button>
          </Form.Item>
        </Form>

        {/* Demo credentials hint */}
        <div style={{
          marginTop: 24,
          padding: '12px 16px',
          background: 'rgba(139, 92, 246, 0.1)',
          borderRadius: 12,
          border: '1px solid rgba(139, 92, 246, 0.2)',
        }}>
          <Text style={{ color: '#a78bfa', fontSize: 12, display: 'block', textAlign: 'center' }}>
            測試帳號：admin@b2bc.com / newpass123
          </Text>
        </div>
      </Card>
    </div>
  );
}
