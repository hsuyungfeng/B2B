import { useState } from 'react';
import { Card, Row, Col, Typography, Button, Tag, Input, Select, Rate, message } from 'antd';
import { 
  ShoppingCartOutlined, 
  HeartOutlined, 
  SearchOutlined,
  FilterOutlined,
  StarOutlined,
  FireOutlined,
  ShopOutlined,
  TagOutlined,
  ShoppingOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import ProductDetailModal from '../../components/product/ProductDetailModal';


const { Title, Text } = Typography;
const { Search } = Input;

interface PriceTier {
  minQuantity: number;
  tierPrice: number;
  discount: number;
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  rating: number;
  reviewCount: number;
  image: string;
  category: string;
  tags: string[];
  supplier: string;
  stock: number;
  isNew?: boolean;
  isHot?: boolean;
  // 集購相關字段
  groupPurchaseTotal: number;
  groupPurchaseGoal: number;
  groupPurchaseProgress: number;
  groupPurchaseParticipants: number;
  priceTiers: PriceTier[];
  timeRemaining: string;
  timeEnd: string;
}

const categories = [
  { value: 'all', label: '所有分類' },
  { value: 'fresh', label: '生鮮蔬果' },
  { value: 'snacks', label: '零食飲料' },
  { value: 'daily', label: '生活用品' },
  { value: 'health', label: '健康保健' },
  { value: 'home', label: '家居廚具' },
];

const tags = [
  { value: 'organic', label: '有機', color: '#10b981' },
  { value: 'discount', label: '特價', color: '#ef4444' },
  { value: 'new', label: '新品', color: '#3b82f6' },
  { value: 'hot', label: '熱銷', color: '#f59e0b' },
  { value: 'local', label: '在地', color: '#8b5cf6' },
];

const suppliers = [
  { value: 'all', label: '所有供應商' },
  { value: 'organic-farm', label: '有機農場' },
  { value: 'tea-company', label: '台灣茶業公司' },
  { value: 'local-market', label: '在地市集' },
];

export default function ConsumerPage() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [products, setProducts] = useState<Product[]>([
    {
      id: '1',
      name: '台灣高山茶葉禮盒',
      description: '精選阿里山高山茶，香氣濃郁，口感甘醇',
      price: 1200,
      originalPrice: 1500,
      discount: 20,
      rating: 4.8,
      reviewCount: 128,
      image: 'https://images.unsplash.com/photo-1561047029-3000c68339ca?w=400&h=300&fit=crop',
      category: 'fresh',
      tags: ['organic', 'local', 'hot'],
      supplier: '台灣茶業公司',
      stock: 70,
      isHot: true,
      groupPurchaseTotal: 85,
      groupPurchaseGoal: 100,
      groupPurchaseProgress: 85,
      groupPurchaseParticipants: 42,
      priceTiers: [
        { minQuantity: 50, tierPrice: 1200, discount: 20 },
        { minQuantity: 80, tierPrice: 1100, discount: 27 },
        { minQuantity: 100, tierPrice: 1000, discount: 33 },
      ],
      timeRemaining: '3天12小時',
      timeEnd: '2026-03-10T23:59:59',
    },
    {
      id: '2',
      name: '有機蔬菜箱',
      description: '當季新鮮有機蔬菜，產地直送，健康無毒',
      price: 800,
      originalPrice: 1000,
      discount: 20,
      rating: 4.9,
      reviewCount: 256,
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop',
      category: 'fresh',
      tags: ['organic', 'new', 'discount'],
      supplier: '有機農場',
      stock: 5,
      isNew: true,
      groupPurchaseTotal: 120,
      groupPurchaseGoal: 150,
      groupPurchaseProgress: 80,
      groupPurchaseParticipants: 68,
      priceTiers: [
        { minQuantity: 50, tierPrice: 800, discount: 20 },
        { minQuantity: 100, tierPrice: 750, discount: 25 },
        { minQuantity: 150, tierPrice: 700, discount: 30 },
      ],
      timeRemaining: '2天6小時',
      timeEnd: '2026-03-09T18:00:00',
    },
    {
      id: '3',
      name: '手工果醬禮盒',
      description: '天然水果手工製作，無添加防腐劑',
      price: 450,
      rating: 4.7,
      reviewCount: 89,
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w-400&h=300&fit=crop',
      category: 'snacks',
      tags: ['organic', 'local'],
      supplier: '在地市集',
      stock: 42,
      groupPurchaseTotal: 65,
      groupPurchaseGoal: 80,
      groupPurchaseProgress: 81,
      groupPurchaseParticipants: 35,
      priceTiers: [
        { minQuantity: 30, tierPrice: 450, discount: 10 },
        { minQuantity: 50, tierPrice: 420, discount: 16 },
        { minQuantity: 80, tierPrice: 400, discount: 20 },
      ],
      timeRemaining: '5天',
      timeEnd: '2026-03-12T12:00:00',
    },
    {
      id: '4',
      name: '天然蜂蜜',
      description: '純正百花蜜，營養豐富，口感細膩',
      price: 680,
      rating: 4.6,
      reviewCount: 156,
      image: 'https://images.unsplash.com/photo-1587049352851-8d4e89133924?w=400&h=300&fit=crop',
      category: 'health',
      tags: ['organic', 'hot'],
      supplier: '有機農場',
      stock: 23,
      isHot: true,
      groupPurchaseTotal: 45,
      groupPurchaseGoal: 60,
      groupPurchaseProgress: 75,
      groupPurchaseParticipants: 28,
      priceTiers: [
        { minQuantity: 20, tierPrice: 680, discount: 15 },
        { minQuantity: 40, tierPrice: 650, discount: 19 },
        { minQuantity: 60, tierPrice: 620, discount: 23 },
      ],
      timeRemaining: '1天18小時',
      timeEnd: '2026-03-08T10:00:00',
    },
    {
      id: '5',
      name: '陶瓷餐具組',
      description: '日式簡約設計，安全無毒釉料',
      price: 1250,
      originalPrice: 1800,
      discount: 30,
      rating: 4.5,
      reviewCount: 67,
      image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop',
      category: 'home',
      tags: ['new', 'discount'],
      supplier: '在地市集',
      stock: 18,
      isNew: true,
      groupPurchaseTotal: 22,
      groupPurchaseGoal: 30,
      groupPurchaseProgress: 73,
      groupPurchaseParticipants: 15,
      priceTiers: [
        { minQuantity: 10, tierPrice: 1250, discount: 30 },
        { minQuantity: 20, tierPrice: 1150, discount: 36 },
        { minQuantity: 30, tierPrice: 1050, discount: 42 },
      ],
      timeRemaining: '4天',
      timeEnd: '2026-03-11T20:00:00',
    },
    {
      id: '6',
      name: '堅果綜合包',
      description: '五種堅果混合，低溫烘焙，保留營養',
      price: 320,
      rating: 4.4,
      reviewCount: 203,
      image: 'https://images.unsplash.com/photo-1540914124281-342587941389?w=400&h=300&fit=crop',
      category: 'snacks',
      tags: ['organic', 'hot'],
      supplier: '有機農場',
      stock: 56,
      isHot: true,
      groupPurchaseTotal: 95,
      groupPurchaseGoal: 120,
      groupPurchaseProgress: 79,
      groupPurchaseParticipants: 52,
      priceTiers: [
        { minQuantity: 50, tierPrice: 320, discount: 20 },
        { minQuantity: 80, tierPrice: 300, discount: 25 },
        { minQuantity: 120, tierPrice: 280, discount: 30 },
      ],
      timeRemaining: '6天12小時',
      timeEnd: '2026-03-13T14:00:00',
    },
  ]);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const filteredProducts = products.filter(product => {
    if (selectedCategory !== 'all' && product.category !== selectedCategory) return false;
    if (selectedSupplier !== 'all' && product.supplier !== selectedSupplier) return false;
    if (selectedTags.length > 0 && !selectedTags.some(tag => product.tags.includes(tag))) return false;
    if (searchQuery && !product.name.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !product.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleAddToCart = (productId: string) => {
    console.log('Added to cart:', productId);
    // 這裡可以添加加入購物車的邏輯
  };

  const handleAddToWishlist = (productId: string) => {
    console.log('Added to wishlist:', productId);
    // 這裡可以添加加入收藏的邏輯
  };

  const handleProductClick = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      setSelectedProduct(product);
      setModalVisible(true);
    }
  };

  const handleInstantOrder = (_productId: string, quantity: number) => {
    message.success(`已成功下單 ${quantity} 件商品！1小時內可自由撤銷。`);
    setModalVisible(false);
    // 這裡可以調用後端 API 進行即時下單
    // api.orders.createInstantOrder({ productId, quantity });
  };

  const handleLoadMoreProducts = () => {
    setLoading(true);
    // 模擬加載更多產品
    setTimeout(() => {
      const newProducts: Product[] = [
        {
          id: '7',
          name: '有機蜂蜜',
          description: '純天然有機蜂蜜，無添加糖分',
          price: 450,
          originalPrice: 550,
          discount: 18,
          rating: 4.7,
          reviewCount: 89,
          image: 'https://images.unsplash.com/photo-1587049352851-8d4e89133924?w=400&h=300&fit=crop',
          category: 'health',
          tags: ['organic', 'new'],
          supplier: '有機農場',
          stock: 45,
          isNew: true,
          groupPurchaseTotal: 38,
          groupPurchaseGoal: 50,
          groupPurchaseProgress: 76,
          groupPurchaseParticipants: 24,
          priceTiers: [
            { minQuantity: 20, tierPrice: 450, discount: 18 },
            { minQuantity: 35, tierPrice: 420, discount: 24 },
            { minQuantity: 50, tierPrice: 400, discount: 27 },
          ],
          timeRemaining: '3天8小時',
          timeEnd: '2026-03-10T16:00:00',
        },
        {
          id: '8',
          name: '手工皂禮盒',
          description: '天然植物精油手工皂，溫和潔淨',
          price: 680,
          originalPrice: 850,
          discount: 20,
          rating: 4.9,
          reviewCount: 156,
          image: 'https://images.unsplash.com/photo-1556228578-9c360e1d8d34?w=400&h=300&fit=crop',
          category: 'daily',
          tags: ['organic', 'local'],
          supplier: '在地市集',
          stock: 32,
          isHot: true,
          groupPurchaseTotal: 28,
          groupPurchaseGoal: 40,
          groupPurchaseProgress: 70,
          groupPurchaseParticipants: 18,
          priceTiers: [
            { minQuantity: 15, tierPrice: 680, discount: 20 },
            { minQuantity: 25, tierPrice: 650, discount: 24 },
            { minQuantity: 40, tierPrice: 620, discount: 27 },
          ],
          timeRemaining: '2天',
          timeEnd: '2026-03-09T00:00:00',
        },
      ];
      setProducts(prev => [...prev, ...newProducts]);
      setLoading(false);
    }, 1000);
  };

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 20px' }}>
      {/* Hero Section */}
      <div style={{
        background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
        borderRadius: 24,
        padding: '60px 48px',
        marginBottom: 40,
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 20px 25px -5px rgba(139, 92, 246, 0.3), 0 8px 10px -6px rgba(139, 92, 246, 0.2)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
      }}>
        <div style={{
          position: 'absolute',
          top: -100,
          right: -100,
          width: 300,
          height: 300,
          background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)',
          borderRadius: '50%',
          animation: 'float 6s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute',
          bottom: -50,
          left: -50,
          width: 200,
          height: 200,
          background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)',
          borderRadius: '50%',
          animation: 'float 8s ease-in-out infinite 1s',
        }} />
        
        <Row align="middle" gutter={[40, 20]}>
          <Col xs={24} lg={14}>
            <Title level={1} style={{ 
              color: '#fff', 
              marginBottom: 20,
              fontSize: 56,
              fontWeight: 800,
              lineHeight: 1.2,
              textShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
            }}>
              發現優質商品
            </Title>
            <Text style={{ 
              color: 'rgba(255,255,255,0.95)', 
              fontSize: 20,
              lineHeight: 1.6,
              marginBottom: 40,
              display: 'block',
              fontWeight: 400,
            }}>
              精選在地優質供應商，嚴選健康、新鮮、有機的商品
              <br />
              讓您享受最純粹的購物體驗
            </Text>
            <Search
              placeholder="搜尋商品名稱、描述或供應商..."
              size="large"
              prefix={<SearchOutlined style={{ color: '#8b5cf6' }} />}
              style={{
                maxWidth: 500,
                borderRadius: 12,
                overflow: 'hidden',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
              }}
              onSearch={setSearchQuery}
            />
          </Col>
          <Col xs={24} lg={10}>
            <div style={{
              display: 'flex',
              justifyContent: 'center',
            }}>
              <div style={{
                width: 240,
                height: 240,
                background: 'rgba(255,255,255,0.15)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px dashed rgba(255,255,255,0.4)',
                backdropFilter: 'blur(10px)',
                animation: 'pulse 3s ease-in-out infinite',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
              }}>
                <ShoppingOutlined style={{ 
                  fontSize: 96, 
                  color: '#fff',
                  filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))',
                }} />
              </div>
            </div>
          </Col>
        </Row>
      </div>

      {/* Filters */}
      <Card
        style={{
          borderRadius: 16,
          marginBottom: 32,
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
          background: '#ffffff',
          backdropFilter: 'blur(8px)',
        }}
        styles={{ body: { padding: '24px' } }}
      >
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={6}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 12,
              padding: '8px 0',
            }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)',
              }}>
                <FilterOutlined style={{ color: '#fff', fontSize: 18 }} />
              </div>
              <div>
                <Text strong style={{ fontSize: 16, color: '#1e293b' }}>
                  篩選條件
                </Text>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  精準找到您需要的商品
                </div>
              </div>
            </div>
          </Col>
          <Col xs={24} md={6}>
            <Select
              style={{ width: '100%' }}
              placeholder="商品分類"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categories}
              suffixIcon={<TagOutlined style={{ color: '#8b5cf6' }} />}
              variant="filled"
            />
          </Col>
          <Col xs={24} md={6}>
            <Select
              style={{ width: '100%' }}
              placeholder="供應商"
              value={selectedSupplier}
              onChange={setSelectedSupplier}
              options={suppliers}
              suffixIcon={<ShopOutlined style={{ color: '#8b5cf6' }} />}
              variant="filled"
            />
          </Col>
          <Col xs={24} md={6}>
            <Select
              mode="multiple"
              style={{ width: '100%' }}
              placeholder="標籤"
              value={selectedTags}
              onChange={setSelectedTags}
              options={tags.map(tag => ({
                value: tag.value,
                label: (
                  <span style={{ 
                    color: tag.color, 
                    fontWeight: 600,
                    fontSize: 13,
                  }}>
                    {tag.label}
                  </span>
                ),
              }))}
              maxTagCount={2}
              variant="filled"
            />
          </Col>
        </Row>
      </Card>

      {/* Product Grid */}
      <Row gutter={[24, 24]}>
        {filteredProducts.map((product) => (
          <Col key={product.id} xs={24} sm={12} lg={8} xl={6}>
             <Card
               hoverable
               styles={{
                 body: {
                   padding: 20,
                   flex: 1,
                   display: 'flex',
                   flexDirection: 'column',
                 }
               }}
               style={{
                 borderRadius: 16,
                 border: '1px solid #e2e8f0',
                 boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                 transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                 height: '100%',
                 display: 'flex',
                 flexDirection: 'column',
                 cursor: 'pointer',
                 background: '#ffffff',
               }}
               onClick={() => handleProductClick(product.id)}
             >
               {/* Product Image */}
               <div style={{
                 position: 'relative',
                 marginBottom: 16,
                 borderRadius: 12,
                 overflow: 'hidden',
                 height: 200,
                 background: `linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)`,
                 display: 'flex',
                 alignItems: 'center',
                 justifyContent: 'center',
                 border: '1px solid #e2e8f0',
               }}>
                {product.discount && (
                  <div style={{
                    position: 'absolute',
                    top: 12,
                    left: 12,
                    background: '#ef4444',
                    color: '#fff',
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    zIndex: 1,
                  }}>
                    -{product.discount}%
                  </div>
                )}
                {product.isNew && (
                  <div style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    background: '#3b82f6',
                    color: '#fff',
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    zIndex: 1,
                  }}>
                    新品
                  </div>
                )}
                {product.isHot && (
                  <div style={{
                    position: 'absolute',
                    top: product.isNew ? 40 : 12,
                    right: 12,
                    background: '#f59e0b',
                    color: '#fff',
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    zIndex: 1,
                  }}>
                    <FireOutlined /> 熱銷
                  </div>
                )}
                 <div style={{
                   fontSize: 64,
                   color: '#cbd5e1',
                   opacity: 0.7,
                   transition: 'all 0.3s',
                 }}>
                   🛒
                 </div>
              </div>

              {/* Product Info */}
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: 8 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {product.supplier}
                  </Text>
                </div>
                
                 <Title level={4} style={{ 
                   marginBottom: 8,
                   fontSize: 16,
                   lineHeight: 1.4,
                   color: '#1e293b',
                   fontWeight: 600,
                 }}>
                   {product.name}
                 </Title>
                
                 <Text type="secondary" style={{ 
                   fontSize: 13,
                   lineHeight: 1.5,
                   marginBottom: 12,
                   display: 'block',
                   color: '#64748b',
                   minHeight: 40,
                 }}>
                   {product.description}
                 </Text>

                {/* Tags */}
                <div style={{ marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {product.tags.map(tag => {
                    const tagInfo = tags.find(t => t.value === tag);
                    return tagInfo ? (
                       <Tag
                         key={tag}
                         style={{
                           margin: 0,
                           border: `1px solid ${tagInfo.color}30`,
                           background: `${tagInfo.color}15`,
                           color: tagInfo.color,
                           borderRadius: 6,
                           fontSize: 11,
                           padding: '2px 8px',
                           fontWeight: 600,
                           transition: 'all 0.2s',
                         }}
                       >
                         {tagInfo.label}
                       </Tag>
                    ) : null;
                  })}
                </div>

                {/* Rating */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Rate 
                    disabled 
                    defaultValue={product.rating} 
                    style={{ fontSize: 14 }}
                    character={<StarOutlined />}
                  />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    ({product.reviewCount})
                  </Text>
                </div>

                {/* Price */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'baseline', 
                  gap: 8,
                  marginBottom: 16,
                }}>
                   <Text strong style={{ 
                     fontSize: 20, 
                     color: '#8b5cf6',
                     fontWeight: 700,
                   }}>
                     NT$ {product.price.toLocaleString()}
                   </Text>
                  {product.originalPrice && (
                    <Text delete type="secondary" style={{ fontSize: 14 }}>
                      NT$ {product.originalPrice.toLocaleString()}
                    </Text>
                  )}
                </div>

                {/* Stock */}
                <div style={{ marginBottom: 12 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    庫存: {product.stock} 件
                  </Text>
                  <div style={{
                    width: '100%',
                    height: 4,
                    background: '#e2e8f0',
                    borderRadius: 2,
                    marginTop: 4,
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${Math.min(100, (product.stock / 100) * 100)}%`,
                      height: '100%',
                      background: product.stock > 20 ? '#10b981' : '#f59e0b',
                      borderRadius: 2,
                    }} />
                  </div>
                </div>

                {/* Group Purchase Progress */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      集購進度
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
                      {product.groupPurchaseTotal}/{product.groupPurchaseGoal} 件
                    </Text>
                  </div>
                  <div style={{
                    width: '100%',
                    height: 6,
                    background: '#e2e8f0',
                    borderRadius: 3,
                    overflow: 'hidden',
                    position: 'relative',
                  }}>
                    <div style={{
                      width: `${product.groupPurchaseProgress}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #8b5cf6 0%, #7c3aed 100%)',
                      borderRadius: 3,
                      transition: 'width 0.3s ease',
                    }} />
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    marginTop: 4,
                    fontSize: 11,
                    color: '#64748b',
                  }}>
                    <span>
                      <FireOutlined style={{ marginRight: 4, fontSize: 10 }} />
                      {product.groupPurchaseParticipants} 人參與
                    </span>
                    <span>
                      <ClockCircleOutlined style={{ marginRight: 4, fontSize: 10 }} />
                      {product.timeRemaining}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8 }}>
                 <Button
                   type="primary"
                   icon={<ShoppingCartOutlined />}
                   style={{
                     flex: 1,
                     background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                     border: 'none',
                     borderRadius: 10,
                     fontWeight: 600,
                     height: 40,
                     boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)',
                     transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                   }}
                   onClick={() => handleAddToCart(product.id)}
                 >
                   加入購物車
                 </Button>
                 <Button
                   icon={<HeartOutlined />}
                   style={{
                     borderColor: '#e2e8f0',
                     borderRadius: 10,
                     height: 40,
                     width: 40,
                     transition: 'all 0.3s',
                   }}
                   onClick={() => handleAddToWishlist(product.id)}
                 />
              </div>
            </Card>
          </Col>
        ))}
       </Row>

      {/* Load More Button */}
      {filteredProducts.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <Button
            type="primary"
            size="large"
            loading={loading}
            onClick={handleLoadMoreProducts}
            style={{
              background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
              border: 'none',
              borderRadius: 12,
              padding: '12px 32px',
              fontWeight: 500,
              fontSize: 16,
            }}
          >
            {loading ? '加載中...' : '加載更多商品'}
          </Button>
        </div>
      )}

      {/* Empty State */}
      {filteredProducts.length === 0 && (
        <Card
          style={{
            borderRadius: 16,
            border: 'none',
            textAlign: 'center',
            padding: '60px 20px',
            background: '#f8fafc',
          }}
        >
          <div style={{ fontSize: 64, marginBottom: 24, color: '#cbd5e1' }}>
            🛒
          </div>
          <Title level={3} style={{ marginBottom: 12 }}>
            找不到相關商品
          </Title>
          <Text type="secondary" style={{ marginBottom: 24, display: 'block' }}>
            試試調整篩選條件或搜尋關鍵字
          </Text>
          <Button
            type="primary"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedTags([]);
              setSelectedSupplier('all');
              setSearchQuery('');
            }}
            style={{
              background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
              border: 'none',
              borderRadius: 8,
            }}
          >
            清除所有篩選
          </Button>
        </Card>
      )}

      {/* Stats */}
        <Card
          styles={{
            body: {
              padding: '32px 24px',
            }
          }}
          style={{
            borderRadius: 16,
            marginTop: 40,
            border: '1px solid #e2e8f0',
            background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
          }}
        >
        <Row gutter={[24, 24]}>
          <Col xs={24} sm={6}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#8b5cf6',
                marginBottom: 8,
              }}>
                {products.length}
              </div>
              <Text type="secondary">總商品數</Text>
            </div>
          </Col>
          <Col xs={24} sm={6}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#10b981',
                marginBottom: 8,
              }}>
                {new Set(products.map(p => p.supplier)).size}
              </div>
              <Text type="secondary">合作供應商</Text>
            </div>
          </Col>
          <Col xs={24} sm={6}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#f59e0b',
                marginBottom: 8,
              }}>
                4.7
              </div>
              <Text type="secondary">平均評分</Text>
            </div>
          </Col>
          <Col xs={24} sm={6}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#3b82f6',
                marginBottom: 8,
              }}>
                95%
              </div>
              <Text type="secondary">滿意度</Text>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          product={selectedProduct}
          onInstantOrder={handleInstantOrder}
        />
      )}
    </div>
  );
}