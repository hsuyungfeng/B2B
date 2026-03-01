import { useEffect, useState } from 'react';
import { Table, Button, Tag, Space, Modal, message, Card, Tooltip, Tabs } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, ShoppingOutlined, AppstoreOutlined } from '@ant-design/icons';
import { b2bProductsApi } from '../../services/api';
import type { B2bProduct } from '../../types';
import EnhancedProductForm from '../../components/product/EnhancedProductForm';
import CategoryTree from '../../components/category/CategoryTree';


const statusConfig: Record<string, { text: string; color: string }> = {
  draft: { text: '草稿', color: '#94a3b8' },
  active: { text: '上架', color: '#10b981' },
  paused: { text: '暫停', color: '#f59e0b' },
  closed: { text: '關閉', color: '#ef4444' },
};

export default function SupplierProductsPage() {
  const [products, setProducts] = useState<B2bProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<B2bProduct | null>(null);
  const [activeTab, setActiveTab] = useState('products');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await b2bProductsApi.list();
      setProducts(data);
    } catch {
      message.error('載入失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const handleEdit = (product: B2bProduct) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await b2bProductsApi.delete(id);
      message.success('刪除成功');
      loadProducts();
    } catch {
      message.error('刪除失敗');
    }
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      if (editingProduct) {
        await b2bProductsApi.update(editingProduct.id, values);
        message.success('更新成功');
      } else {
        await b2bProductsApi.create(values);
        message.success('新增成功');
      }
      setModalOpen(false);
      loadProducts();
    } catch {
      message.error(editingProduct ? '更新失敗' : '新增失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleCategorySelect = (categoryId: string) => {
    console.log('Selected category:', categoryId);
  };

  const columns = [
    { title: '商品名稱', dataIndex: 'title', key: 'title' },
    { 
      title: '分類', 
      dataIndex: 'categoryId', 
      key: 'categoryId',
      render: (categoryId: string) => {
        const categories: Record<string, string> = {
          'electronics': '電子產品',
          'clothing': '服裝',
          'food': '食品',
          'home': '家居用品',
        };
        return categories[categoryId] || categoryId || '-';
      }
    },
    { title: '基礎價格', dataIndex: 'basePrice', key: 'basePrice', render: (v: number) => `¥${v}` },
    { title: '庫存', dataIndex: 'capacity', key: 'capacity' },
    { 
      title: '已訂購', 
      dataIndex: 'totalOrdered', 
      key: 'totalOrdered',
      render: (v: number) => <span style={{ color: '#10b981', fontWeight: 500 }}>{v}</span>,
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
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: B2bProduct) => (
        <Space>
          <Tooltip title="編輯">
            <Button 
              size="small" 
              icon={<EditOutlined />} 
              onClick={() => handleEdit(record)}
              style={{ borderRadius: 8, borderColor: '#8b5cf6', color: '#8b5cf6' }}
            />
          </Tooltip>
          <Tooltip title="刪除">
            <Button 
              size="small" 
              danger 
              icon={<DeleteOutlined />} 
              onClick={() => handleDelete(record.id)}
              style={{ borderRadius: 8 }}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'products',
      label: (
        <span>
          <ShoppingOutlined />
          商品列表
        </span>
      ),
      children: (
        <Card
          style={{ borderRadius: 16, border: '1px solid #334155', background: 'rgba(30, 41, 59, 0.8)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}
          styles={{ body: { padding: 0 } }}
        >
          <div style={{ padding: '16px 24px', borderBottom: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(15, 23, 42, 0.8)' }}>
            <div style={{ color: '#94a3b8', fontSize: 14 }}>
              共 <span style={{ color: '#10b981', fontWeight: 600 }}>{products.length}</span> 項商品
            </div>
             <Space>
              <Button 
                icon={<ReloadOutlined />} 
                onClick={loadProducts} 
                style={{ 
                  borderRadius: 8,
                  background: 'rgba(30, 41, 59, 0.8)',
                  border: '1px solid #475569',
                  color: '#cbd5e1',
                }}
              >
                重新載入
              </Button>
              <Button 
                type="primary" 
                icon={<PlusOutlined />} 
                onClick={handleCreate}
                style={{
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.4)',
                  fontWeight: 500,
                }}
              >
                新增商品
              </Button>
            </Space>
          </div>
          <Table 
            columns={columns} 
            dataSource={products} 
            rowKey="id" 
            loading={loading}
            pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 項商品` }}
            style={{ background: 'transparent' }}
            rowClassName={() => 'dark-table-row'}
          />
        </Card>
      ),
    },
    {
      key: 'categories',
      label: (
        <span>
          <AppstoreOutlined />
          分類管理
        </span>
      ),
      children: <CategoryTree onSelectCategory={handleCategorySelect} />,
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, color: '#f1f5f9', fontWeight: 700 }}>
          <ShoppingOutlined style={{ marginRight: 12, color: '#10b981' }} />
          B2B 商品管理
        </h2>
        <p style={{ margin: '8px 0 0', color: '#94a3b8', fontSize: 14 }}>
          管理供應商商品庫存、上架狀態與分類結構
        </p>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        style={{ background: 'transparent' }}
        tabBarStyle={{ marginBottom: 16 }}
      />

      <Modal
        title={<span style={{ fontWeight: 600, fontSize: 18 }}>{editingProduct ? '編輯商品' : '新增商品'}</span>}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={900}
        style={{ top: 20 }}
        destroyOnClose
      >
        <EnhancedProductForm
          initialValues={editingProduct || {}}
          onSubmit={handleSubmit}
          loading={loading}
        />
      </Modal>
    </div>
  );
};