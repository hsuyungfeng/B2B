import { useState, useEffect } from 'react';
import { Table, Card, Button, Modal, Form, Input, InputNumber, Space, Tag, message, Row, Col, Statistic } from 'antd';
import { ShoppingCartOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, DollarOutlined } from '@ant-design/icons';

interface B2bProduct {
  id: string;
  supplierId: string;
  title: string;
  description?: string;
  basePrice: number;
  capacity: number;
  totalOrdered: number;
  status: string;
  supplier?: {
    email: string;
    companyName?: string;
  };
}

export default function B2bPurchasePage() {
  const [products, setProducts] = useState<B2bProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<B2bProduct | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      // TODO: 從 API 載入商品
      // const { data } = await b2bProductsApi.list();
      // setProducts(data);
      
      // 暫時使用模擬資料
      const mockProducts: B2bProduct[] = [
        {
          id: '1',
          supplierId: 'supplier1',
          title: '台灣高山茶葉',
          description: '精選台灣高山茶葉，香氣濃郁',
          basePrice: 1200,
          capacity: 100,
          totalOrdered: 30,
          status: 'active',
          supplier: { email: 'supplier1@example.com', companyName: '台灣茶業公司' },
        },
        {
          id: '2',
          supplierId: 'supplier2',
          title: '有機蔬菜箱',
          description: '當季有機蔬菜，新鮮直送',
          basePrice: 800,
          capacity: 50,
          totalOrdered: 45,
          status: 'active',
          supplier: { email: 'supplier2@example.com', companyName: '有機農場' },
        },
      ];
      setProducts(mockProducts);
    } catch (error) {
      message.error('載入商品失敗');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = (product: B2bProduct) => {
    setSelectedProduct(product);
    form.resetFields();
    form.setFieldsValue({ quantity: 1 });
    setModalOpen(true);
  };

  const handleViewDetails = (product: B2bProduct) => {
    Modal.info({
      title: product.title,
      content: (
        <div>
          <p><strong>供應商：</strong>{product.supplier?.companyName || product.supplier?.email}</p>
          <p><strong>單價：</strong>${product.basePrice?.toLocaleString()}</p>
          <p><strong>庫存：</strong>{product.capacity - product.totalOrdered} / {product.capacity}</p>
          <p><strong>狀態：</strong>{product.status}</p>
          {product.description && <p><strong>描述：</strong>{product.description}</p>}
        </div>
      ),
    });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (!selectedProduct) return;

      // 檢查庫存
      const available = selectedProduct.capacity - selectedProduct.totalOrdered;
      if (values.quantity > available) {
        message.error(`庫存不足，僅剩 ${available} 件`);
        return;
      }

      // TODO: 建立訂單 API
      // await b2bOrdersApi.create({
      //   productId: selectedProduct.id,
      //   quantity: values.quantity,
      //   notes: values.notes,
      // });
      
      message.success('訂單建立成功 (API 待實作)');
      setModalOpen(false);
      loadProducts();
    } catch (error) {
      message.error('建立訂單失敗');
    }
  };

  const columns = [
    {
      title: '商品名稱',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: B2bProduct) => (
        <div>
          <div style={{ fontWeight: 500 }}>{text}</div>
          <div style={{ fontSize: 12, color: '#666' }}>
            供應商：{record.supplier?.companyName || record.supplier?.email}
          </div>
        </div>
      ),
    },
    {
      title: '單價',
      dataIndex: 'basePrice',
      key: 'basePrice',
      render: (price: number) => <span style={{ color: '#f50' }}>${price?.toLocaleString()}</span>,
    },
    {
      title: '庫存',
      key: 'stock',
      render: (_: any, record: B2bProduct) => {
        const available = record.capacity - record.totalOrdered;
        return (
          <div>
            <div>{available} / {record.capacity}</div>
            <div style={{ fontSize: 12, color: available > 0 ? '#52c41a' : '#f50' }}>
              {available > 0 ? '有庫存' : '已售完'}
            </div>
          </div>
        );
      },
    },
    {
      title: '狀態',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { text: string; color: string }> = {
          active: { text: '上架中', color: 'green' },
          draft: { text: '草稿', color: 'orange' },
          closed: { text: '已結標', color: 'red' },
          paused: { text: '暫停', color: 'gray' },
        };
        const s = statusMap[status] || { text: status, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_: any, record: B2bProduct) => {
        const available = record.capacity - record.totalOrdered;
        const canPurchase = record.status === 'active' && available > 0;
        
        return (
          <Space>
            <Button size="small" icon={<EyeOutlined />} onClick={() => handleViewDetails(record)}>
              詳情
            </Button>
            <Button
              size="small"
              type="primary"
              icon={<ShoppingCartOutlined />}
              onClick={() => handlePurchase(record)}
              disabled={!canPurchase}
            >
              採購
            </Button>
          </Space>
        );
      },
    },
  ];

  const availableProducts = products.filter(p => p.status === 'active');
  const totalValue = availableProducts.reduce((sum, p) => sum + p.basePrice, 0);

  return (
    <Card
      title="B2B 採購"
      extra={
        <Button icon={<ReloadOutlined />} onClick={loadProducts}>
          重新載入
        </Button>
      }
    >
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title="可採購商品"
              value={availableProducts.length}
              prefix={<ShoppingCartOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="總價值"
              value={totalValue}
              precision={0}
              prefix={<DollarOutlined />}
              suffix="元"
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="供應商數"
              value={new Set(products.map(p => p.supplierId)).size}
              prefix={<PlusOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Table
        dataSource={products}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="建立採購訂單"
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="確認採購"
        cancelText="取消"
      >
        {selectedProduct && (
          <div style={{ marginBottom: 16 }}>
            <div><strong>商品：</strong>{selectedProduct.title}</div>
            <div><strong>供應商：</strong>{selectedProduct.supplier?.companyName || selectedProduct.supplier?.email}</div>
            <div><strong>單價：</strong>${selectedProduct.basePrice?.toLocaleString()}</div>
            <div><strong>可用庫存：</strong>{selectedProduct.capacity - selectedProduct.totalOrdered}</div>
          </div>
        )}
        <Form form={form} layout="vertical">
          <Form.Item
            name="quantity"
            label="採購數量"
            rules={[
              { required: true, message: '請輸入採購數量' },
              { type: 'number', min: 1, message: '數量至少為 1' },
            ]}
          >
            <InputNumber
              min={1}
              max={selectedProduct ? selectedProduct.capacity - selectedProduct.totalOrdered : 1}
              style={{ width: '100%' }}
              placeholder="請輸入採購數量"
            />
          </Form.Item>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={3} placeholder="可選填備註資訊" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}