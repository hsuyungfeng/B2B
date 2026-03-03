import { Modal, Row, Col, Typography, Button, Progress, Statistic, Divider, Tag, Space, Image } from 'antd';
import { ShoppingCartOutlined, HeartOutlined, FireOutlined, ClockCircleOutlined, UserOutlined, CheckCircleOutlined } from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

interface PriceTier {
  minQuantity: number;
  tierPrice: number;
  discount: number;
}

interface ProductDetailModalProps {
  visible: boolean;
  onClose: () => void;
  product: {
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
  };
  onInstantOrder: (productId: string, quantity: number) => void;
}

export default function ProductDetailModal({
  visible,
  onClose,
  product,
  onInstantOrder,
}: ProductDetailModalProps) {
  // 計算進度百分比
  const progressPercentage = Math.min(100, (product.groupPurchaseTotal / product.groupPurchaseGoal) * 100);
  
  // 計算剩餘時間
  const calculateTimeRemaining = () => {
    const endTime = new Date(product.timeEnd);
    const now = new Date();
    const diffMs = endTime.getTime() - now.getTime();
    
    if (diffMs <= 0) return '已結束';
    
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}天${hours}小時`;
    if (hours > 0) return `${hours}小時${minutes}分鐘`;
    return `${minutes}分鐘`;
  };

  // 獲取當前價格階梯
  const getCurrentPriceTier = () => {
    const sortedTiers = [...product.priceTiers].sort((a, b) => a.minQuantity - b.minQuantity);
    for (const tier of sortedTiers) {
      if (product.groupPurchaseTotal >= tier.minQuantity) {
        return tier;
      }
    }
    return sortedTiers[sortedTiers.length - 1];
  };

  const currentTier = getCurrentPriceTier();

  return (
    <Modal
      open={visible}
      onCancel={onClose}
      footer={null}
      width={1000}
      centered
      styles={{
        body: {
          padding: 0,
        },
      }}
    >
      <div style={{ padding: 32 }}>
        <Row gutter={[32, 32]}>
          {/* 左側：商品圖片與基本信息 */}
          <Col xs={24} lg={12}>
            <div style={{
              borderRadius: 16,
              overflow: 'hidden',
              marginBottom: 24,
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              position: 'relative',
            }}>
              <Image
                src={product.image}
                alt={product.name}
                style={{
                  width: '100%',
                  height: 400,
                  objectFit: 'cover',
                }}
                preview={false}
              />
              
              {/* 標籤 */}
              <div style={{
                position: 'absolute',
                top: 16,
                left: 16,
                display: 'flex',
                gap: 8,
              }}>
                {product.isNew && (
                  <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
                    新品
                  </Tag>
                )}
                {product.isHot && (
                  <Tag color="orange" style={{ margin: 0, fontWeight: 600 }}>
                    熱銷
                  </Tag>
                )}
                {product.discount && (
                  <Tag color="red" style={{ margin: 0, fontWeight: 600 }}>
                    -{product.discount}%
                  </Tag>
                )}
              </div>
            </div>

            {/* 商品基本信息 */}
            <div>
              <Title level={2} style={{ marginBottom: 8 }}>
                {product.name}
              </Title>
              
              <Space size={[8, 8]} wrap style={{ marginBottom: 16 }}>
                <Tag color="purple">{product.category}</Tag>
                <Tag color="green">{product.supplier}</Tag>
                {product.tags.map(tag => (
                  <Tag key={tag} color="default">{tag}</Tag>
                ))}
              </Space>

              <Paragraph style={{ 
                fontSize: 16, 
                lineHeight: 1.6,
                color: '#475569',
                marginBottom: 24,
              }}>
                {product.description}
              </Paragraph>

              {/* 評分 */}
              <div style={{ marginBottom: 24 }}>
                <Space>
                  <Text strong style={{ fontSize: 18 }}>
                    {product.rating.toFixed(1)}
                  </Text>
                  <div>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} style={{ color: i < Math.floor(product.rating) ? '#f59e0b' : '#cbd5e1' }}>
                        ★
                      </span>
                    ))}
                  </div>
                  <Text type="secondary">
                    ({product.reviewCount} 則評價)
                  </Text>
                </Space>
              </div>
            </div>
          </Col>

          {/* 右側：集購進度與價格 */}
          <Col xs={24} lg={12}>
            {/* 價格顯示 */}
            <div style={{ 
              background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
              borderRadius: 16,
              padding: 24,
              marginBottom: 24,
              border: '1px solid #e2e8f0',
            }}>
              <Row gutter={[16, 16]}>
                <Col span={24}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    {product.originalPrice && (
                      <Text delete type="secondary" style={{ fontSize: 18 }}>
                        NT${product.originalPrice}
                      </Text>
                    )}
                    <Title level={1} style={{ margin: 0, color: '#8b5cf6' }}>
                      NT${currentTier.tierPrice}
                    </Title>
                    {currentTier.discount > 0 && (
                      <Tag color="red" style={{ fontSize: 14, fontWeight: 600 }}>
                        省 {currentTier.discount}%
                      </Tag>
                    )}
                  </div>
                  <Text type="secondary">
                    當前價格階梯：{currentTier.minQuantity}件以上
                  </Text>
                </Col>

                <Col span={24}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <FireOutlined style={{ color: '#f59e0b', fontSize: 20 }} />
                    <Text strong style={{ fontSize: 16 }}>
                      集購進度
                    </Text>
                  </div>
                  
                  <div style={{ marginTop: 12 }}>
                    <Progress
                      percent={progressPercentage}
                      strokeColor={{
                        '0%': '#8b5cf6',
                        '100%': '#7c3aed',
                      }}
                      strokeWidth={8}
                      showInfo={false}
                      style={{ marginBottom: 8 }}
                    />
                    
                    <Row gutter={16}>
                      <Col span={12}>
                        <Statistic
                          title="已集購"
                          value={product.groupPurchaseTotal}
                          suffix={`/ ${product.groupPurchaseGoal} 件`}
                          valueStyle={{ color: '#8b5cf6', fontSize: 24 }}
                        />
                      </Col>
                      <Col span={12}>
                        <Statistic
                          title="參與人數"
                          value={product.groupPurchaseParticipants}
                          prefix={<UserOutlined />}
                          valueStyle={{ color: '#10b981', fontSize: 24 }}
                        />
                      </Col>
                    </Row>
                  </div>
                </Col>

                <Col span={24}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <ClockCircleOutlined style={{ color: '#6366f1', fontSize: 20 }} />
                    <Text strong style={{ fontSize: 16 }}>
                      剩餘時間
                    </Text>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <Text style={{ fontSize: 24, fontWeight: 600, color: '#6366f1' }}>
                      {calculateTimeRemaining()}
                    </Text>
                    <Text type="secondary" style={{ display: 'block', marginTop: 4 }}>
                      截止時間：{new Date(product.timeEnd).toLocaleString('zh-TW')}
                    </Text>
                  </div>
                </Col>
              </Row>
            </div>

            {/* 價格階梯長方圖 */}
            <div style={{ 
              background: '#ffffff',
              borderRadius: 16,
              padding: 24,
              marginBottom: 24,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}>
              <Title level={4} style={{ marginBottom: 16 }}>
                價格階梯
              </Title>
              
              <div style={{ marginBottom: 16 }}>
                {product.priceTiers.map((tier, index) => {
                  const isCurrentTier = tier.minQuantity === currentTier.minQuantity;
                  const widthPercentage = (tier.minQuantity / product.priceTiers[product.priceTiers.length - 1].minQuantity) * 100;
                  
                  return (
                    <div key={index} style={{ marginBottom: 12 }}>
                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between',
                        marginBottom: 4,
                      }}>
                        <Text strong={isCurrentTier} style={{ color: isCurrentTier ? '#8b5cf6' : '#475569' }}>
                          {tier.minQuantity} 件以上
                        </Text>
                        <Text strong={isCurrentTier} style={{ color: isCurrentTier ? '#8b5cf6' : '#475569' }}>
                          NT${tier.tierPrice}
                          {tier.discount > 0 && (
                            <Text type="secondary" style={{ marginLeft: 8 }}>
                              (省 {tier.discount}%)
                            </Text>
                          )}
                        </Text>
                      </div>
                      <div style={{
                        height: 24,
                        background: isCurrentTier 
                          ? 'linear-gradient(90deg, #8b5cf6 0%, #7c3aed 100%)'
                          : '#e2e8f0',
                        borderRadius: 12,
                        width: `${widthPercentage}%`,
                        transition: 'all 0.3s ease',
                        position: 'relative',
                        overflow: 'hidden',
                      }}>
                        {isCurrentTier && (
                          <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 50%, transparent 100%)',
                            animation: 'shimmer 2s infinite',
                          }} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <Text type="secondary">
                價格隨集購數量增加而降低，達到門檻數量後價格自動更新
              </Text>
            </div>

            {/* 立即下單按鈕 */}
            <div style={{ marginTop: 24 }}>
              <Row gutter={16}>
                <Col span={12}>
                  <Button
                    type="primary"
                    size="large"
                    icon={<ShoppingCartOutlined />}
                    style={{
                      width: '100%',
                      height: 56,
                      background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                      border: 'none',
                      borderRadius: 12,
                      fontSize: 16,
                      fontWeight: 600,
                    }}
                    onClick={() => onInstantOrder(product.id, 1)}
                  >
                    立即下單
                  </Button>
                </Col>
                <Col span={12}>
                  <Button
                    size="large"
                    icon={<HeartOutlined />}
                    style={{
                      width: '100%',
                      height: 56,
                      borderRadius: 12,
                      fontSize: 16,
                      fontWeight: 600,
                    }}
                  >
                    加入收藏
                  </Button>
                </Col>
              </Row>
              
              <div style={{ marginTop: 16 }}>
                <Text type="secondary" style={{ fontSize: 14 }}>
                  <CheckCircleOutlined style={{ color: '#10b981', marginRight: 8 }} />
                  1小時內可自由撤銷訂單，超過1小時需申請審核
                </Text>
              </div>
            </div>
          </Col>
        </Row>

        {/* 商品規格 */}
        <Divider />
        <div style={{ marginTop: 32 }}>
          <Title level={4} style={{ marginBottom: 16 }}>
            商品規格
          </Title>
          <Row gutter={[24, 16]}>
            <Col xs={24} sm={12} md={8}>
              <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8 }}>
                <Text type="secondary">庫存數量</Text>
                <div style={{ fontSize: 20, fontWeight: 600, color: '#8b5cf6' }}>
                  {product.stock} 件
                </div>
              </div>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8 }}>
                <Text type="secondary">供應商</Text>
                <div style={{ fontSize: 20, fontWeight: 600, color: '#10b981' }}>
                  {product.supplier}
                </div>
              </div>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8 }}>
                <Text type="secondary">商品分類</Text>
                <div style={{ fontSize: 20, fontWeight: 600, color: '#6366f1' }}>
                  {product.category}
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </div>
    </Modal>
  );
}