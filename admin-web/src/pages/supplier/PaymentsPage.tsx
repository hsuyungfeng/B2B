import { useState, useEffect } from 'react';
import { Table, Card, Button, Space, Tag, Input, DatePicker, Select, Statistic, Row, Col, message } from 'antd';
import { SearchOutlined, DownloadOutlined, EyeOutlined } from '@ant-design/icons';
import { paymentsApi } from '../../services/api';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

interface PaymentRecord {
  id: string;
  order_id: string;
  order_type: string;
  amount: number;
  payment_method: string;
  status: string;
  transaction_id?: string;
  paid_at?: string;
  created_at: string;
}

export default function PaymentsPage() {
  const [loading, setLoading] = useState(false);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({
    status: '',
    payment_method: '',
    dateRange: undefined as [Dayjs | null | undefined, Dayjs | null | undefined] | undefined,
    search: '',
  });

  const loadPayments = async (page = 1) => {
    setLoading(true);
    try {
      const params: any = {
        page,
        limit: pagination.pageSize,
      };
      
      if (filters.status) params.status = filters.status;
      if (filters.payment_method) params.payment_method = filters.payment_method;
      if (filters.search) params.search = filters.search;
      if (filters.dateRange && filters.dateRange[0] && filters.dateRange[1]) {
        params.start_date = filters.dateRange[0].format('YYYY-MM-DD');
        params.end_date = filters.dateRange[1].format('YYYY-MM-DD');
      }

      const { data } = await paymentsApi.list(params);
      setPayments(data.items);
      setPagination(prev => ({ ...prev, current: page, total: data.total }));
    } catch (error) {
      message.error('載入收款紀錄失敗');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleTableChange = (pagination: any) => {
    loadPayments(pagination.current);
  };

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    loadPayments(1);
  };

  const handleReset = () => {
    setFilters({
      status: '',
      payment_method: '',
      dateRange: undefined,
      search: '',
    });
    loadPayments(1);
  };

  const columns = [
    {
      title: '訂單編號',
      dataIndex: 'order_id',
      key: 'order_id',
      render: (id: string, record: PaymentRecord) => (
        <span>{record.order_type === 'b2b' ? 'B2B-' : 'B2C-'}{id.substring(0, 8)}</span>
      ),
    },
    {
      title: '訂單類型',
      dataIndex: 'order_type',
      key: 'order_type',
      render: (type: string) => (
        <Tag color={type === 'b2b' ? 'blue' : 'green'}>
          {type === 'b2b' ? 'B2B 訂單' : 'B2C 訂單'}
        </Tag>
      ),
    },
    {
      title: '金額',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `NT$ ${amount.toLocaleString()}`,
    },
    {
      title: '付款方式',
      dataIndex: 'payment_method',
      key: 'payment_method',
      render: (method: string) => {
        const methods: Record<string, string> = {
          'credit_card': '信用卡',
          'bank_transfer': '銀行轉帳',
          'line_pay': 'LINE Pay',
          'cash': '現金',
        };
        return methods[method] || method;
      },
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusConfig: Record<string, { color: string; text: string }> = {
          'pending': { color: 'orange', text: '待付款' },
          'processing': { color: 'blue', text: '處理中' },
          'completed': { color: 'green', text: '已完成' },
          'failed': { color: 'red', text: '失敗' },
          'refunded': { color: 'purple', text: '已退款' },
        };
        const config = statusConfig[status] || { color: 'default', text: status };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: '交易時間',
      dataIndex: 'paid_at',
      key: 'paid_at',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '建立時間',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: PaymentRecord) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            查看
          </Button>
        </Space>
      ),
    },
  ];

  const handleViewDetail = (record: PaymentRecord) => {
    message.info(`查看收款紀錄 ${record.id}`);
  };

  const handleExport = () => {
    message.success('匯出功能開發中');
  };

  const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const completedAmount = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <div>
      <Card title="收款紀錄管理" style={{ marginBottom: 16 }}>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Statistic
              title="總收款金額"
              value={totalAmount}
              prefix="NT$"
              styles={{ content: { color: '#3f8600' } }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="已收款金額"
              value={completedAmount}
              prefix="NT$"
              styles={{ content: { color: '#1890ff' } }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="待收款金額"
              value={totalAmount - completedAmount}
              prefix="NT$"
              styles={{ content: { color: '#faad14' } }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="總筆數"
              value={payments.length}
              styles={{ content: { color: '#722ed1' } }}
            />
          </Col>
        </Row>

        <Space style={{ marginBottom: 16 }}>
          <Input
            placeholder="搜尋訂單編號"
            value={filters.search}
            onChange={e => handleFilterChange('search', e.target.value)}
            style={{ width: 200 }}
          />
          <Select
            placeholder="付款狀態"
            value={filters.status || undefined}
            onChange={value => handleFilterChange('status', value)}
            style={{ width: 120 }}
            allowClear
          >
            <Option value="pending">待付款</Option>
            <Option value="processing">處理中</Option>
            <Option value="completed">已完成</Option>
            <Option value="failed">失敗</Option>
          </Select>
          <Select
            placeholder="付款方式"
            value={filters.payment_method || undefined}
            onChange={value => handleFilterChange('payment_method', value)}
            style={{ width: 120 }}
            allowClear
          >
            <Option value="credit_card">信用卡</Option>
            <Option value="bank_transfer">銀行轉帳</Option>
            <Option value="line_pay">LINE Pay</Option>
            <Option value="cash">現金</Option>
          </Select>
          <RangePicker
            value={filters.dateRange}
            onChange={value => handleFilterChange('dateRange', value)}
            style={{ width: 250 }}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
            搜尋
          </Button>
          <Button onClick={handleReset}>重置</Button>
          <Button icon={<DownloadOutlined />} onClick={handleExport}>
            匯出
          </Button>
        </Space>

        <Table
          columns={columns}
          dataSource={payments}
          rowKey="id"
          loading={loading}
          pagination={pagination}
          onChange={handleTableChange}
        />
      </Card>
    </div>
  );
}