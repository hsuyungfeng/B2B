import { useState, useEffect } from 'react';
import { Table, Card, Tabs, Select, Space, Tag, Button, Statistic, Row, Col, message } from 'antd';
import { ReloadOutlined, DollarOutlined, TeamOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { feesApi, paymentsApi, bonusApi } from '../../services/api';

const statusLabels: Record<string, { text: string; color: string }> = {
  unpaid: { text: '未付款', color: 'red' },
  paid: { text: '已付款', color: 'green' },
  pending: { text: '處理中', color: 'orange' },
  completed: { text: '已完成', color: 'green' },
};

const userTypeLabels: Record<string, string> = {
  supplier: '供應商',
  leader: '團購主',
  consumer: '消費者',
};

interface FeeRecord {
  id: string;
  userId: string;
  userType: string;
  period: string;
  orderTotal: number;
  feeAmount: number;
  feeRate: number;
  status: string;
  createdAt?: string;
}

interface PaymentRecord {
  id: string;
  orderId: string;
  orderType: string;
  userId: string;
  amount: number;
  paymentMethod: string;
  status: string;
  transactionId: string;
  paidAt?: string;
}

interface BonusRecord {
  id: string;
  userId: string;
  userType: string;
  amount: number;
  balance: number;
  reason: string;
  status: string;
  createdAt?: string;
}

export default function SettlementPage() {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('fees');
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [bonusLogs, setBonusLogs] = useState<BonusRecord[]>([]);
  const [userType, setUserType] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'fees') {
        const { data } = await feesApi.getAll({ userType: userType || undefined });
        setFees(data as FeeRecord[]);
      } else if (activeTab === 'payments') {
        const { data } = await paymentsApi.list();
        setPayments(data as PaymentRecord[]);
      } else if (activeTab === 'bonus') {
        const { data } = await bonusApi.getAll({ userType: userType || undefined });
        setBonusLogs(data as BonusRecord[]);
      }
    } catch (error) {
      message.error('載入資料失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleUserTypeChange = (value: string | null) => {
    setUserType(value);
  };

  const handleSearch = () => {
    loadData();
  };

  const feesColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 280,
      ellipsis: true,
    },
    {
      title: '用戶類型',
      dataIndex: 'userType',
      key: 'userType',
      render: (type: string) => userTypeLabels[type] || type,
    },
    {
      title: '期間',
      dataIndex: 'period',
      key: 'period',
    },
    {
      title: '訂單總額',
      dataIndex: 'orderTotal',
      key: 'orderTotal',
      render: (v: number) => `$${v?.toLocaleString() || 0}`,
    },
    {
      title: '費用金額',
      dataIndex: 'feeAmount',
      key: 'feeAmount',
      render: (v: number) => <span style={{ color: '#f50' }}>${v?.toLocaleString() || 0}</span>,
    },
    {
      title: '費率',
      dataIndex: 'feeRate',
      key: 'feeRate',
      render: (v: number) => v ? `${(v * 100).toFixed(2)}%` : '-',
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const s = statusLabels[status] || { text: status, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      },
    },
    {
      title: '建立時間',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => date ? new Date(date).toLocaleString('zh-TW') : '-',
    },
  ];

  const paymentsColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 280,
      ellipsis: true,
    },
    {
      title: '訂單類型',
      dataIndex: 'orderType',
      key: 'orderType',
      render: (type: string) => type === 'b2b' ? 'B2B' : 'B2C',
    },
    {
      title: '金額',
      dataIndex: 'amount',
      key: 'amount',
      render: (v: number) => <span style={{ color: '#52c41a' }}>${v?.toLocaleString() || 0}</span>,
    },
    {
      title: '付款方式',
      dataIndex: 'paymentMethod',
      key: 'paymentMethod',
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const s = statusLabels[status] || { text: status, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      },
    },
    {
      title: '交易 ID',
      dataIndex: 'transactionId',
      key: 'transactionId',
      ellipsis: true,
    },
    {
      title: '付款時間',
      dataIndex: 'paidAt',
      key: 'paidAt',
      render: (date: string) => date ? new Date(date).toLocaleString('zh-TW') : '-',
    },
  ];

  const bonusColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 280,
      ellipsis: true,
    },
    {
      title: '用戶類型',
      dataIndex: 'userType',
      key: 'userType',
      render: (type: string) => userTypeLabels[type] || type,
    },
    {
      title: '金額',
      dataIndex: 'amount',
      key: 'amount',
      render: (v: number) => (
        <span style={{ color: v >= 0 ? '#52c41a' : '#f50' }}>
          {v >= 0 ? '+' : ''}{v?.toLocaleString() || 0}
        </span>
      ),
    },
    {
      title: '餘額',
      dataIndex: 'balance',
      key: 'balance',
      render: (v: number) => `$${v?.toLocaleString() || 0}`,
    },
    {
      title: '原因',
      dataIndex: 'reason',
      key: 'reason',
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const s = statusLabels[status] || { text: status, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      },
    },
    {
      title: '建立時間',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => date ? new Date(date).toLocaleString('zh-TW') : '-',
    },
  ];

  const totalFees = fees.reduce((sum, f) => sum + (f.feeAmount || 0), 0);
  const totalPayments = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalBonus = bonusLogs.reduce((sum, b) => sum + (b.amount || 0), 0);

  return (
    <Card title="結算管理">
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title="平台費用總額"
              value={totalFees}
              precision={0}
              prefix={<DollarOutlined />}
              suffix="元"
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="付款總額"
              value={totalPayments}
              precision={0}
              prefix={<ShoppingCartOutlined />}
              suffix="元"
              styles={{ content: { color: '#3f8600' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="購物金變動"
              value={totalBonus}
              precision={0}
              prefix={<TeamOutlined />}
              suffix="元"
              styles={{ content: { color: totalBonus >= 0 ? '#3f8600' : '#cf1322' } }}
            />
          </Card>
        </Col>
      </Row>

      <Space style={{ marginBottom: 16 }}>
        <Select
          style={{ width: 120 }}
          placeholder="用戶類型"
          allowClear
          value={userType}
          onChange={handleUserTypeChange}
          options={[
            { value: 'supplier', label: '供應商' },
            { value: 'leader', label: '團購主' },
            { value: 'consumer', label: '消費者' },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={handleSearch}>
          查詢
        </Button>
      </Space>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'fees',
            label: '平台費用',
            children: (
              <Table
                dataSource={fees}
                columns={feesColumns}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
              />
            ),
          },
          {
            key: 'payments',
            label: '付款記錄',
            children: (
              <Table
                dataSource={payments}
                columns={paymentsColumns}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
              />
            ),
          },
          {
            key: 'bonus',
            label: '購物金記錄',
            children: (
              <Table
                dataSource={bonusLogs}
                columns={bonusColumns}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
              />
            ),
          },
        ]}
      />
    </Card>
  );
}