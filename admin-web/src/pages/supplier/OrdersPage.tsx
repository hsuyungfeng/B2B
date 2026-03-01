import { useEffect, useState } from 'react';
import { Table, Button, Tag, Space, Modal, message, Card, Tooltip } from 'antd';
import { CheckOutlined, CloseOutlined, EyeOutlined, ReloadOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { b2bOrdersApi } from '../../services/api';
import type { B2bOrder } from '../../types';
import dayjs from 'dayjs';

const statusConfig: Record<string, { text: string; color: string }> = {
  pending: { text: '待確認', color: '#f59e0b' },
  confirmed: { text: '已確認', color: '#3b82f6' },
  completed: { text: '已完成', color: '#10b981' },
  cancelled: { text: '已取消', color: '#ef4444' },
};

export default function SupplierOrdersPage() {
  const [orders, setOrders] = useState<B2bOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<B2bOrder | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await b2bOrdersApi.supplierOrders();
      setOrders(data);
    } catch {
      message.error('載入失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      await b2bOrdersApi.confirm(id);
      message.success('已確認');
      loadOrders();
    } catch {
      message.error('操作失敗');
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await b2bOrdersApi.complete(id);
      message.success('已完成');
      loadOrders();
    } catch {
      message.error('操作失敗');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await b2bOrdersApi.cancel(id);
      message.success('已取消');
      loadOrders();
    } catch {
      message.error('操作失敗');
    }
  };

  const columns = [
    {
      title: '訂單',
      key: 'order',
      render: (_: any, record: B2bOrder) => (
        <div>
          <div style={{ fontWeight: 500, color: '#1e293b' }}>#{record.id.slice(0, 8)}</div>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>{record.product?.title || 'N/A'}</div>
        </div>
      ),
    },
    { 
      title: '數量', 
      dataIndex: 'quantity', 
      key: 'quantity',
      width: 80,
      render: (v: number) => <span style={{ fontWeight: 500 }}>{v}</span>,
    },
    { 
      title: '單價', 
      dataIndex: 'tierPriceAtOrder', 
      key: 'price',
      render: (v: number) => <span style={{ color: '#64748b' }}>NT$ {v}</span>,
    },
    { 
      title: '總價', 
      dataIndex: 'finalPrice', 
      key: 'total',
      render: (v: number) => <span style={{ fontWeight: 600, color: '#10b981' }}>NT$ {v}</span>,
    },
    { 
      title: '狀態', 
      dataIndex: 'status', 
      key: 'status',
      render: (s: string) => {
        const config = statusConfig[s] || { text: s, color: '#94a3b8' };
        return (
          <Tag style={{
            background: `${config.color}15`,
            color: config.color,
            border: `1px solid ${config.color}30`,
            borderRadius: 8,
            padding: '4px 12px',
          }}>
            {config.text}
          </Tag>
        );
      }
    },
    { 
      title: '日期', 
      dataIndex: 'createdAt', 
      key: 'createdAt',
      render: (d: string) => <span style={{ color: '#64748b', fontSize: 13 }}>{dayjs(d).format('MM/DD HH:mm')}</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: B2bOrder) => (
        <Space>
          <Tooltip title="查看詳情">
            <Button 
              size="small" 
              icon={<EyeOutlined />} 
              onClick={() => setSelectedOrder(record)}
              style={{ borderRadius: 8 }}
            />
          </Tooltip>
          {record.status === 'pending' && (
            <Tooltip title="確認訂單">
              <Button 
                size="small" 
                type="primary"
                icon={<CheckOutlined />}
                onClick={() => handleConfirm(record.id)}
                style={{ borderRadius: 8, background: '#3b82f6', borderColor: '#3b82f6' }}
              />
            </Tooltip>
          )}
          {record.status === 'confirmed' && (
            <Tooltip title="標記完成">
              <Button 
                size="small" 
                type="primary"
                icon={<CheckOutlined />}
                onClick={() => handleComplete(record.id)}
                style={{ borderRadius: 8, background: '#10b981', borderColor: '#10b981' }}
              />
            </Tooltip>
          )}
          {record.status !== 'completed' && record.status !== 'cancelled' && (
            <Tooltip title="取消訂單">
              <Button 
                size="small" 
                danger 
                icon={<CloseOutlined />}
                onClick={() => handleCancel(record.id)}
                style={{ borderRadius: 8 }}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, color: '#1e293b', fontWeight: 700 }}>
          <ShoppingCartOutlined style={{ marginRight: 12, color: '#10b981' }} />
          B2B 訂單管理
        </h2>
        <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 14 }}>
          管理供應商訂單與出貨狀態
        </p>
      </div>

      <Card
        style={{ borderRadius: 16, border: 'none', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ color: '#64748b', fontSize: 14 }}>
            共 <span style={{ color: '#10b981', fontWeight: 600 }}>{orders.length}</span> 筆訂單
          </div>
          <Button icon={<ReloadOutlined />} onClick={loadOrders} style={{ borderRadius: 8 }}>
            重新載入
          </Button>
        </div>
        <Table 
          columns={columns} 
          dataSource={orders} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 筆訂單` }}
        />
      </Card>

      <Modal
        title={<span style={{ fontWeight: 600 }}>訂單詳情</span>}
        open={!!selectedOrder}
        onCancel={() => setSelectedOrder(null)}
        footer={null}
        width={480}
      >
        {selectedOrder && (
          <div style={{ padding: '8px 0' }}>
            <div style={{ marginBottom: 16, padding: 16, background: '#f8fafc', borderRadius: 12 }}>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>訂單編號</div>
              <div style={{ fontWeight: 500, color: '#1e293b', fontFamily: 'monospace' }}>{selectedOrder.id}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ padding: 12, background: '#f8fafc', borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>數量</div>
                <div style={{ fontWeight: 600, color: '#1e293b' }}>{selectedOrder.quantity}</div>
              </div>
              <div style={{ padding: 12, background: '#f8fafc', borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>單價</div>
                <div style={{ fontWeight: 600, color: '#1e293b' }}>NT$ {selectedOrder.tierPriceAtOrder}</div>
              </div>
              <div style={{ padding: 12, background: '#f0fdf4', borderRadius: 10, gridColumn: 'span 2' }}>
                <div style={{ fontSize: 12, color: '#10b981' }}>總價</div>
                <div style={{ fontWeight: 700, color: '#10b981', fontSize: 18 }}>NT$ {selectedOrder.finalPrice}</div>
              </div>
              <div style={{ padding: 12, background: '#f8fafc', borderRadius: 10, gridColumn: 'span 2' }}>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>狀態</div>
                <Tag style={{
                  background: `${statusConfig[selectedOrder.status]?.color || '#94a3b8'}15`,
                  color: statusConfig[selectedOrder.status]?.color || '#94a3b8',
                  border: `1px solid ${statusConfig[selectedOrder.status]?.color || '#94a3b8'}30`,
                  borderRadius: 8,
                  padding: '4px 12px',
                  marginTop: 4,
                }}>
                  {statusConfig[selectedOrder.status]?.text || selectedOrder.status}
                </Tag>
              </div>
            </div>
            <div style={{ marginTop: 16, fontSize: 13, color: '#64748b' }}>
              建立於 {dayjs(selectedOrder.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              {selectedOrder.settledAt && (
                <> · 結標於 {dayjs(selectedOrder.settledAt).format('YYYY-MM-DD HH:mm:ss')}</>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
