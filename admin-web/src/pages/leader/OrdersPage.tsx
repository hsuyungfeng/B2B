import { useEffect, useState } from 'react';
import { Table, Button, Tag, Space, message, Typography } from 'antd';
import { CarOutlined, CloseOutlined } from '@ant-design/icons';
import { b2cOrdersApi } from '../../services/api';
import type { B2cOrder } from '../../types';
import dayjs from 'dayjs';

const { Title } = Typography;

export default function LeaderOrdersPage() {
  const [orders, setOrders] = useState<B2cOrder[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await b2cOrdersApi.leaderOrders();
      setOrders(data);
    } catch {
      message.error('載入失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      await b2cOrdersApi.confirm(id);
      message.success('已確認');
      loadOrders();
    } catch {
      message.error('操作失敗');
    }
  };

  const handleShip = async (id: string) => {
    try {
      await b2cOrdersApi.ship(id);
      message.success('已出貨');
      loadOrders();
    } catch {
      message.error('操作失敗');
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await b2cOrdersApi.complete(id);
      message.success('已完成');
      loadOrders();
    } catch {
      message.error('操作失敗');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await b2cOrdersApi.cancel(id);
      message.success('已取消');
      loadOrders();
    } catch {
      message.error('操作失敗');
    }
  };

  const statusColors: Record<string, string> = {
    pending: 'orange',
    confirmed: 'blue',
    shipped: 'cyan',
    completed: 'green',
    cancelled: 'red',
  };

  const paymentColors: Record<string, string> = {
    pending: 'orange',
    paid: 'green',
    failed: 'red',
    refunded: 'purple',
  };

  const columns = [
    { title: '訂單編號', dataIndex: 'id', key: 'id', render: (id: string) => id.slice(0, 8) },
    { title: '商品', dataIndex: ['product', 'title'], key: 'product' },
    { title: '數量', dataIndex: 'quantity', key: 'quantity' },
    { title: '總價', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => `NT$ ${v}` },
    { 
      title: '訂單狀態', 
      dataIndex: 'status', 
      key: 'status',
      render: (s: string) => <Tag color={statusColors[s]}>{s.toUpperCase()}</Tag>
    },
    { 
      title: '付款狀態', 
      dataIndex: 'paymentStatus', 
      key: 'paymentStatus',
      render: (s: string) => <Tag color={paymentColors[s]}>{s.toUpperCase()}</Tag>
    },
    { title: '日期', dataIndex: 'createdAt', key: 'createdAt', render: (d: string) => dayjs(d).format('MM-DD HH:mm') },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: B2cOrder) => (
        <Space>
          {record.status === 'pending' && (
            <Button type="primary" size="small" onClick={() => handleConfirm(record.id)}>確認</Button>
          )}
          {record.status === 'confirmed' && (
            <Button type="primary" size="small" icon={<CarOutlined />} onClick={() => handleShip(record.id)}>出貨</Button>
          )}
          {record.status === 'shipped' && (
            <Button type="primary" size="small" onClick={() => handleComplete(record.id)}>完成</Button>
          )}
          {record.status !== 'completed' && record.status !== 'cancelled' && (
            <Button danger size="small" icon={<CloseOutlined />} onClick={() => handleCancel(record.id)}>取消</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>B2C 訂單管理</Title>
      <Table columns={columns} dataSource={orders} rowKey="id" loading={loading} />
    </div>
  );
}
