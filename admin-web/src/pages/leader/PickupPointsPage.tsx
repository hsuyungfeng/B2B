import { useEffect, useState } from 'react';
import { Table, Button, Space, Modal, message, Typography, Form, Input } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { pickupPointsApi } from '../../services/api';
import type { PickupPoint } from '../../types';

const { Title } = Typography;

export default function PickupPointsPage() {
  const [points, setPoints] = useState<PickupPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPoint, setEditingPoint] = useState<PickupPoint | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadPoints();
  }, []);

  const loadPoints = async () => {
    setLoading(true);
    try {
      const { data } = await pickupPointsApi.my();
      setPoints(data);
    } catch {
      message.error('載入失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingPoint(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (point: PickupPoint) => {
    setEditingPoint(point);
    form.setFieldsValue(point);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await pickupPointsApi.delete(id);
      message.success('已刪除');
      loadPoints();
    } catch {
      message.error('刪除失敗');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingPoint) {
        await pickupPointsApi.update(editingPoint.id, values);
        message.success('已更新');
      } else {
        await pickupPointsApi.create(values);
        message.success('已建立');
      }
      setModalOpen(false);
      loadPoints();
    } catch {
      message.error('操作失敗');
    }
  };

  const columns = [
    { title: '名稱', dataIndex: 'name', key: 'name' },
    { title: '地址', dataIndex: 'address', key: 'address' },
    { title: '電話', dataIndex: 'contactPhone', key: 'contactPhone' },
    { title: '營業時間', dataIndex: 'businessHours', key: 'businessHours' },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: PickupPoint) => (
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
        <Title level={2}>取貨點管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新增取貨點</Button>
      </div>
      <Table columns={columns} dataSource={points} rowKey="id" loading={loading} />
      <Modal
        title={editingPoint ? '編輯取貨點' : '新增取貨點'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="名稱" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="address" label="地址" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="contactPhone" label="聯絡電話">
            <Input />
          </Form.Item>
          <Form.Item name="businessHours" label="營業時間">
            <Input.TextArea rows={2} placeholder="週一至週五 09:00-18:00" />
          </Form.Item>
          <Form.Item name="latitude" label="緯度" rules={[{ required: true }]}>
            <Input type="number" step="0.00000001" />
          </Form.Item>
          <Form.Item name="longitude" label="經度" rules={[{ required: true }]}>
            <Input type="number" step="0.00000001" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
