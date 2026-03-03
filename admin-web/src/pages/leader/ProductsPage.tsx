import { useEffect, useState } from 'react';
import { Table, Button, Tag, Space, Modal, message, Typography, Form, Input, InputNumber, Select } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { b2cProductsApi } from '../../services/api';
import type { B2cProduct } from '../../types';

const { Title } = Typography;
const { Option } = Select;

export default function LeaderProductsPage() {
  const [products, setProducts] = useState<B2cProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<B2cProduct | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await b2cProductsApi.my();
      setProducts(data);
    } catch {
      message.error('載入失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingProduct(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (product: B2cProduct) => {
    setEditingProduct(product);
    form.setFieldsValue(product);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await b2cProductsApi.delete(id);
      message.success('已刪除');
      loadProducts();
    } catch {
      message.error('刪除失敗');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingProduct) {
        await b2cProductsApi.update(editingProduct.id, values);
        message.success('已更新');
      } else {
        await b2cProductsApi.create(values);
        message.success('已建立');
      }
      setModalOpen(false);
      loadProducts();
    } catch {
      message.error('操作失敗');
    }
  };

  const statusColors: Record<string, string> = {
    draft: 'default',
    active: 'green',
    closed: 'red',
    paused: 'orange',
  };

  const columns = [
    { title: '商品名稱', dataIndex: 'title', key: 'title' },
    { title: '零售價', dataIndex: 'retailPrice', key: 'retailPrice', render: (v: number) => `NT$ ${v}` },
    { title: '庫存', dataIndex: 'capacity', key: 'capacity' },
    { title: '已訂', dataIndex: 'totalOrdered', key: 'totalOrdered' },
    { 
      title: '狀態', 
      dataIndex: 'status', 
      key: 'status',
      render: (s: string) => <Tag color={statusColors[s]}>{s.toUpperCase()}</Tag>
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: B2cProduct) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => handleEdit(record)}>編輯</Button>
          <Button danger icon={<DeleteOutlined />} size="small" onClick={() => handleDelete(record.id)}>刪除</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={2}>B2C 商品管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新增商品</Button>
      </div>
      <Table columns={columns} dataSource={products} rowKey="id" loading={loading} />
      <Modal
        title={editingProduct ? '編輯商品' : '新增商品'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="商品名稱" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="retailPrice" label="零售價" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="capacity" label="庫存數量">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="狀態" initialValue="draft">
            <Select>
              <Option value="draft">草稿</Option>
              <Option value="active">上架</Option>
              <Option value="paused">暫停</Option>
              <Option value="closed">關閉</Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
