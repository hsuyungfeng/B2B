import { useState, useEffect } from 'react';
import { Table, Card, Button, Modal, Form, Input, Select, Space, Tag, message, Popconfirm, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { usersApi } from '../../services/api';
import type { User } from '../../types';

const roleLabels: Record<string, string> = {
  super_admin: '總管理員',
  supplier: '供應商',
  leader: '團購主',
  consumer: '消費者',
};

const roleColors: Record<string, string> = {
  super_admin: '#8b5cf6',
  supplier: '#10b981',
  leader: '#f59e0b',
  consumer: '#3b82f6',
};

const statusLabels: Record<string, { text: string; color: string }> = {
  active: { text: '啟用', color: '#10b981' },
  inactive: { text: '停用', color: '#ef4444' },
  pending: { text: '待審核', color: '#f59e0b' },
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await usersApi.getAll();
      setUsers(data);
    } catch (error) {
      message.error('載入用戶失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingUser(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue(user);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await usersApi.delete(id);
      message.success('刪除成功');
      loadUsers();
    } catch (error) {
      message.error('刪除失敗');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingUser) {
        await usersApi.update(editingUser.id, values);
        message.success('更新成功');
      } else {
        await usersApi.create(values);
        message.success('建立成功');
      }
      setModalOpen(false);
      loadUsers();
    } catch (error) {
      message.error('操作失敗');
    }
  };

  const columns = [
    {
      title: '用戶',
      key: 'user',
      render: (_: any, record: User) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: `linear-gradient(135deg, ${roleColors[record.role] || '#8b5cf6'} 0%, ${roleColors[record.role] ? '#7c3aed' : '#6366f1'} 100%)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <UserOutlined style={{ color: '#fff', fontSize: 16 }} />
          </div>
          <div>
            <div style={{ fontWeight: 500, color: '#1e293b' }}>{record.email}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{record.phone || '未設定電話'}</div>
          </div>
        </div>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (role: string) => (
        <Tag style={{
          background: `${roleColors[role] || '#8b5cf6'}15`,
          color: roleColors[role] || '#8b5cf6',
          border: `1px solid ${roleColors[role] || '#8b5cf6'}30`,
          borderRadius: 8,
          padding: '4px 12px',
          fontWeight: 500,
        }}>
          {roleLabels[role] || role}
        </Tag>
      ),
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const s = statusLabels[status] || { text: status, color: '#94a3b8' };
        return (
          <Tag style={{
            background: `${s.color}15`,
            color: s.color,
            border: `1px solid ${s.color}30`,
            borderRadius: 8,
            padding: '4px 12px',
          }}>
            {s.text}
          </Tag>
        );
      },
    },
    {
      title: '建立時間',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => (
        <span style={{ color: '#64748b', fontSize: 13 }}>
          {new Date(date).toLocaleString('zh-TW')}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_: any, record: User) => (
        <Space>
          <Tooltip title="編輯">
            <Button 
              size="small" 
              icon={<EditOutlined />} 
              onClick={() => handleEdit(record)}
              style={{
                borderRadius: 8,
                borderColor: '#8b5cf6',
                color: '#8b5cf6',
              }}
            />
          </Tooltip>
          <Popconfirm 
            title="確定刪除？" 
            onConfirm={() => handleDelete(record.id)}
            okText="確定"
            cancelText="取消"
          >
            <Tooltip title="刪除">
              <Button 
                size="small" 
                danger 
                icon={<DeleteOutlined />}
                style={{ borderRadius: 8 }}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ 
        marginBottom: 24,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div>
          <h2 style={{ margin: 0, color: '#1e293b', fontWeight: 700 }}>
            <TeamOutlined style={{ marginRight: 12, color: '#8b5cf6' }} />
            用戶管理
          </h2>
          <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 14 }}>
            管理系統用戶帳號與權限
          </p>
        </div>
      </div>

      <Card
        style={{
          borderRadius: 16,
          border: 'none',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ 
          padding: '16px 24px', 
          borderBottom: '1px solid #f1f5f9',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div style={{ color: '#64748b', fontSize: 14 }}>
            共 <span style={{ color: '#8b5cf6', fontWeight: 600 }}>{users.length}</span> 位用戶
          </div>
          <Space>
            <Button 
              icon={<ReloadOutlined />} 
              onClick={loadUsers}
              style={{ borderRadius: 8 }}
            >
              重新載入
            </Button>
            <Button 
              type="primary" 
              icon={<PlusOutlined />} 
              onClick={handleCreate}
              style={{
                borderRadius: 8,
                background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
                border: 'none',
                boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)',
              }}
            >
              新增用戶
            </Button>
          </Space>
        </div>

        <Table
          dataSource={users}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ 
            pageSize: 10,
            showSizeChanger: false,
            showTotal: (total) => `共 ${total} 位用戶`,
          }}
          style={{ 
            borderRadius: '0 0 16px 16px',
          }}
        />
      </Card>

      <Modal
        title={
          <span style={{ fontWeight: 600 }}>
            {editingUser ? '編輯用戶' : '新增用戶'}
          </span>
        }
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="確定"
        cancelText="取消"
        width={480}
        styles={{
          header: { borderBottom: '1px solid #f1f5f9', paddingBottom: 16 },
          body: { paddingTop: 16 },
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: '請輸入 Email' },
              { type: 'email', message: 'Email 格式不正確' },
            ]}
          >
            <Input placeholder="請輸入 Email" disabled={!!editingUser} style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="phone"
            label="電話"
          >
            <Input placeholder="請輸入電話" style={{ borderRadius: 8 }} />
          </Form.Item>
          {!editingUser && (
            <Form.Item
              name="password"
              label="密碼"
              rules={[{ required: !editingUser, message: '請輸入密碼' }]}
            >
              <Input.Password placeholder="請輸入密碼" style={{ borderRadius: 8 }} />
            </Form.Item>
          )}
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '請選擇角色' }]}
          >
            <Select placeholder="請選擇角色" style={{ borderRadius: 8 }}>
              <Select.Option value="super_admin">總管理員</Select.Option>
              <Select.Option value="supplier">供應商</Select.Option>
              <Select.Option value="leader">團購主</Select.Option>
              <Select.Option value="consumer">消費者</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="status"
            label="狀態"
            rules={[{ required: true, message: '請選擇狀態' }]}
          >
            <Select placeholder="請選擇狀態" style={{ borderRadius: 8 }}>
              <Select.Option value="active">啟用</Select.Option>
              <Select.Option value="inactive">停用</Select.Option>
              <Select.Option value="pending">待審核</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
