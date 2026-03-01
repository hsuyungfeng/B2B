import { useState, useEffect } from 'react';
import { Table, Card, Button, Space, Tag, DatePicker, Select, Statistic, Row, Col, message, Modal, Descriptions } from 'antd';
import { SearchOutlined, EyeOutlined, DollarOutlined, DownloadOutlined } from '@ant-design/icons';
import { billingApi } from '../../services/api';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

interface BillingRecord {
  id: string;
  period: string;
  total_amount: number;
  status: string;
  due_date: string;
  created_at: string;
  details?: {
    order_total: number;
    fee_amount: number;
    fee_rate: number;
    bonus_amount: number;
    net_amount: number;
  };
}

export default function SupplierSettlementPage() {
  const [loading, setLoading] = useState(false);
  const [billingRecords, setBillingRecords] = useState<BillingRecord[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({
    status: '',
    period: '',
    dateRange: undefined as [Dayjs | null | undefined, Dayjs | null | undefined] | undefined,
  });
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<BillingRecord | null>(null);

  const loadBillingRecords = async (page = 1) => {
    setLoading(true);
    try {
      const params: any = {
        page,
        limit: pagination.pageSize,
      };
      
      if (filters.status) params.status = filters.status;
      if (filters.period) params.period = filters.period;
      if (filters.dateRange && filters.dateRange[0] && filters.dateRange[1]) {
        params.start_date = filters.dateRange[0].format('YYYY-MM-DD');
        params.end_date = filters.dateRange[1].format('YYYY-MM-DD');
      }

      const { data } = await billingApi.list(params);
      setBillingRecords(data.items);
      setPagination(prev => ({ ...prev, current: page, total: data.total }));
    } catch (error) {
      message.error('載入結算資訊失敗');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBillingRecords();
  }, []);

  const handleTableChange = (pagination: any) => {
    loadBillingRecords(pagination.current);
  };

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    loadBillingRecords(1);
  };

  const handleReset = () => {
    setFilters({
      status: '',
      period: '',
      dateRange: undefined,
    });
    loadBillingRecords(1);
  };

  const handleViewDetail = async (record: BillingRecord) => {
    try {
      const { data } = await billingApi.detail(record.id);
      setSelectedRecord({ ...record, details: data });
      setDetailModalVisible(true);
    } catch (error) {
      message.error('載入詳細資訊失敗');
    }
  };

  const handlePay = (record: BillingRecord) => {
    Modal.confirm({
      title: '確認付款',
      content: `確定要支付 ${record.period} 的結算款項 NT$ ${record.total_amount.toLocaleString()} 嗎？`,
      onOk: async () => {
        try {
          await billingApi.pay(record.id);
          message.success('付款成功');
          loadBillingRecords(pagination.current);
        } catch (error) {
          message.error('付款失敗');
        }
      },
    });
  };

  const columns = [
    {
      title: '結算期間',
      dataIndex: 'period',
      key: 'period',
      render: (period: string) => {
        const [year, month] = period.split('-');
        return `${year}年${month}月`;
      },
    },
    {
      title: '總金額',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (amount: number) => `NT$ ${amount.toLocaleString()}`,
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusConfig: Record<string, { color: string; text: string }> = {
          'unpaid': { color: 'orange', text: '未付款' },
          'processing': { color: 'blue', text: '處理中' },
          'paid': { color: 'green', text: '已付款' },
          'overdue': { color: 'red', text: '逾期' },
          'cancelled': { color: 'gray', text: '已取消' },
        };
        const config = statusConfig[status] || { color: 'default', text: status };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: '到期日',
      dataIndex: 'due_date',
      key: 'due_date',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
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
      render: (_: any, record: BillingRecord) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            明細
          </Button>
          {record.status === 'unpaid' && (
            <Button
              type="primary"
              size="small"
              icon={<DollarOutlined />}
              onClick={() => handlePay(record)}
            >
              付款
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const totalAmount = billingRecords.reduce((sum, record) => sum + record.total_amount, 0);
  const unpaidAmount = billingRecords
    .filter(r => r.status === 'unpaid')
    .reduce((sum, record) => sum + record.total_amount, 0);
  const overdueAmount = billingRecords
    .filter(r => r.status === 'overdue')
    .reduce((sum, record) => sum + record.total_amount, 0);

  return (
    <div>
      <Card title="結算資訊管理" style={{ marginBottom: 16 }}>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Statistic
              title="總結算金額"
              value={totalAmount}
              prefix="NT$"
              styles={{ content: { color: '#3f8600' } }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="待付款金額"
              value={unpaidAmount}
              prefix="NT$"
              styles={{ content: { color: '#faad14' } }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="逾期金額"
              value={overdueAmount}
              prefix="NT$"
              styles={{ content: { color: '#cf1322' } }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="結算筆數"
              value={billingRecords.length}
              styles={{ content: { color: '#722ed1' } }}
            />
          </Col>
        </Row>

        <Space style={{ marginBottom: 16 }}>
          <Select
            placeholder="結算期間"
            value={filters.period || undefined}
            onChange={value => handleFilterChange('period', value)}
            style={{ width: 150 }}
            allowClear
          >
            <Option value="2025-01">2025年01月</Option>
            <Option value="2025-02">2025年02月</Option>
            <Option value="2025-03">2025年03月</Option>
            <Option value="2025-04">2025年04月</Option>
            <Option value="2025-05">2025年05月</Option>
            <Option value="2025-06">2025年06月</Option>
          </Select>
          <Select
            placeholder="結算狀態"
            value={filters.status || undefined}
            onChange={value => handleFilterChange('status', value)}
            style={{ width: 120 }}
            allowClear
          >
            <Option value="unpaid">未付款</Option>
            <Option value="processing">處理中</Option>
            <Option value="paid">已付款</Option>
            <Option value="overdue">逾期</Option>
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
          <Button icon={<DownloadOutlined />} onClick={() => message.success('匯出功能開發中')}>
            匯出
          </Button>
        </Space>

        <Table
          columns={columns}
          dataSource={billingRecords}
          rowKey="id"
          loading={loading}
          pagination={pagination}
          onChange={handleTableChange}
        />
      </Card>

      <Modal
        title="結算明細"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            關閉
          </Button>,
        ]}
        width={600}
      >
        {selectedRecord && (
          <Descriptions bordered column={1}>
            <Descriptions.Item label="結算期間">
              {selectedRecord.period.split('-')[0]}年{selectedRecord.period.split('-')[1]}月
            </Descriptions.Item>
            <Descriptions.Item label="總金額">
              NT$ {selectedRecord.total_amount.toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="狀態">
              <Tag color={
                selectedRecord.status === 'paid' ? 'green' :
                selectedRecord.status === 'unpaid' ? 'orange' :
                selectedRecord.status === 'overdue' ? 'red' : 'default'
              }>
                {selectedRecord.status === 'paid' ? '已付款' :
                 selectedRecord.status === 'unpaid' ? '未付款' :
                 selectedRecord.status === 'overdue' ? '逾期' : selectedRecord.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="到期日">
              {dayjs(selectedRecord.due_date).format('YYYY-MM-DD')}
            </Descriptions.Item>
            {selectedRecord.details && (
              <>
                <Descriptions.Item label="訂單總額">
                  NT$ {selectedRecord.details.order_total.toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="平台服務費率">
                  {(selectedRecord.details.fee_rate * 100).toFixed(2)}%
                </Descriptions.Item>
                <Descriptions.Item label="平台服務費">
                  NT$ {selectedRecord.details.fee_amount.toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="購物金抵扣">
                  NT$ {selectedRecord.details.bonus_amount.toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="應付淨額">
                  <strong>NT$ {selectedRecord.details.net_amount.toLocaleString()}</strong>
                </Descriptions.Item>
              </>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}