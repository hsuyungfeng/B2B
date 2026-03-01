import React, { useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Row,
  Col,
  Card,
  Tabs,
  Space,
  Tag,
  Upload,
  DatePicker,
  Switch,
  Divider,
  message,
  TreeSelect,
} from 'antd';
import './EnhancedProductForm.css';
import {
  PlusOutlined,
  MinusCircleOutlined,
  UploadOutlined,
  BarcodeOutlined,
  TagOutlined,
  SettingOutlined,
  DollarOutlined,
  FileTextOutlined,
  PictureOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';

const { Option } = Select;
const { TabPane } = Tabs;
const { TextArea } = Input;

interface ProductSpecification {
  id?: string;
  title: string;
  value: string;
  unit?: string;
  sortOrder: number;
}

interface PriceTier {
  id?: string;
  minQuantity: number;
  tierPrice: number;
  discountPercentage: number;
  effectiveDate?: string;
  isActive: boolean;
}

interface EnhancedProductFormProps {
  initialValues?: any;
  onSubmit: (values: any) => Promise<void>;
  loading?: boolean;
}

const EnhancedProductForm: React.FC<EnhancedProductFormProps> = ({
  initialValues,
  onSubmit,
  loading = false,
}) => {
  const [form] = Form.useForm();
  const [specifications, setSpecifications] = useState<ProductSpecification[]>(
    initialValues?.specifications || []
  );
  const [priceTiers, setPriceTiers] = useState<PriceTier[]>(
    initialValues?.priceTiers || []
  );
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const productData = {
        ...values,
        specifications,
        priceTiers,
      };
      await onSubmit(productData);
    } catch (error) {
      console.error('表單驗證失敗:', error);
      message.error('請檢查表單填寫是否正確');
    }
  };

  const addSpecification = () => {
    const newSpec: ProductSpecification = {
      title: '',
      value: '',
      unit: '',
      sortOrder: specifications.length,
    };
    setSpecifications([...specifications, newSpec]);
  };

  const updateSpecification = (index: number, field: keyof ProductSpecification, value: any) => {
    const updated = [...specifications];
    updated[index] = { ...updated[index], [field]: value };
    setSpecifications(updated);
  };

  const removeSpecification = (index: number) => {
    const updated = specifications.filter((_, i) => i !== index);
    setSpecifications(updated);
  };

  const addPriceTier = () => {
    const newTier: PriceTier = {
      minQuantity: 1,
      tierPrice: 0,
      discountPercentage: 0,
      isActive: true,
    };
    setPriceTiers([...priceTiers, newTier]);
  };

  const updatePriceTier = (index: number, field: keyof PriceTier, value: any) => {
    const updated = [...priceTiers];
    updated[index] = { ...updated[index], [field]: value };
    setPriceTiers(updated);
  };

  const removePriceTier = (index: number) => {
    const updated = priceTiers.filter((_, i) => i !== index);
    setPriceTiers(updated);
  };

  const calculateDiscount = (basePrice: number, tierPrice: number) => {
    if (!basePrice || basePrice <= 0) return 0;
    return Math.round(((basePrice - tierPrice) / basePrice) * 100);
  };

  return (
    <div className="enhanced-product-form">
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        className="product-form-container"
      >
        <Tabs defaultActiveKey="basic" className="product-form-tabs">
          {/* 基本資訊標籤頁 */}
          <TabPane
            tab={
              <span>
                <BarcodeOutlined />
                基本資訊
              </span>
            }
            key="basic"
          >
            <Card className="form-section-card" title="商品基本資訊">
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item
                    name="title"
                    label="商品名稱"
                    rules={[{ required: true, message: '請輸入商品名稱' }]}
                  >
                    <Input
                      placeholder="請輸入商品名稱"
                      size="large"
                      className="form-input"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="sku"
                    label="商品編號 (SKU)"
                    rules={[{ required: true, message: '請輸入商品編號' }]}
                  >
                    <Input
                      placeholder="例如：PROD-001"
                      size="large"
                      className="form-input"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item name="brand" label="品牌">
                    <Input
                      placeholder="輸入品牌名稱"
                      size="large"
                      className="form-input"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="categoryId" label="商品分類">
                    <TreeSelect
                      placeholder="選擇商品分類"
                      size="large"
                      className="form-select"
                      treeData={[
                        {
                          title: '電子產品',
                          value: '1',
                          key: '1',
                          children: [
                            {
                              title: '手機',
                              value: '1-1',
                              key: '1-1',
                              children: [
                                { title: '智能手機', value: '1-1-1', key: '1-1-1' },
                                { title: '功能手機', value: '1-1-2', key: '1-1-2' },
                              ],
                            },
                            {
                              title: '電腦',
                              value: '1-2',
                              key: '1-2',
                              children: [
                                { title: '筆記本電腦', value: '1-2-1', key: '1-2-1' },
                                { title: '台式電腦', value: '1-2-2', key: '1-2-2' },
                              ],
                            },
                          ],
                        },
                        {
                          title: '服裝',
                          value: '2',
                          key: '2',
                          children: [
                            {
                              title: '男裝',
                              value: '2-1',
                              key: '2-1',
                              children: [
                                { title: '上衣', value: '2-1-1', key: '2-1-1' },
                                { title: '褲子', value: '2-1-2', key: '2-1-2' },
                              ],
                            },
                            {
                              title: '女裝',
                              value: '2-2',
                              key: '2-2',
                              children: [
                                { title: '連衣裙', value: '2-2-1', key: '2-2-1' },
                                { title: '外套', value: '2-2-2', key: '2-2-2' },
                              ],
                            },
                          ],
                        },
                        {
                          title: '食品',
                          value: '3',
                          key: '3',
                          children: [
                            {
                              title: '生鮮食品',
                              value: '3-1',
                              key: '3-1',
                              children: [
                                { title: '蔬菜', value: '3-1-1', key: '3-1-1' },
                                { title: '水果', value: '3-1-2', key: '3-1-2' },
                              ],
                            },
                            {
                              title: '包裝食品',
                              value: '3-2',
                              key: '3-2',
                              children: [
                                { title: '零食', value: '3-2-1', key: '3-2-1' },
                                { title: '飲料', value: '3-2-2', key: '3-2-2' },
                              ],
                            },
                          ],
                        },
                      ]}
                      treeDefaultExpandAll
                      showSearch
                      treeNodeFilterProp="title"
                      allowClear
                      dropdownStyle={{ maxHeight: 400, overflow: 'auto' }}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item name="shortDescription" label="簡短描述">
                <TextArea
                  rows={2}
                  placeholder="簡短描述商品特色"
                  className="form-textarea"
                />
              </Form.Item>

              <Form.Item name="fullDescription" label="詳細描述">
                <TextArea
                  rows={4}
                  placeholder="詳細描述商品規格、功能、用途等"
                  className="form-textarea"
                />
              </Form.Item>
            </Card>
          </TabPane>

          {/* 價格與庫存標籤頁 */}
          <TabPane
            tab={
              <span>
                <DollarOutlined />
                價格與庫存
              </span>
            }
            key="price"
          >
            <Card className="form-section-card" title="價格設定">
              <Row gutter={24}>
                <Col span={8}>
                  <Form.Item
                    name="basePrice"
                    label="基礎價格"
                    rules={[{ required: true, message: '請輸入基礎價格' }]}
                  >
                    <InputNumber
                      min={0}
                      placeholder="0"
                      size="large"
                      className="form-input-number"
                      style={{ width: '100%' }}
                      prefix="NT$"
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="promotionPrice" label="促銷價格">
                    <InputNumber
                      min={0}
                      placeholder="0"
                      size="large"
                      className="form-input-number"
                      style={{ width: '100%' }}
                      prefix="NT$"
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="costPrice" label="成本價格">
                    <InputNumber
                      min={0}
                      placeholder="0"
                      size="large"
                      className="form-input-number"
                      style={{ width: '100%' }}
                      prefix="NT$"
                    />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            <Card className="form-section-card" title="庫存管理" style={{ marginTop: 16 }}>
              <Row gutter={24}>
                <Col span={8}>
                  <Form.Item
                    name="stockQuantity"
                    label="庫存數量"
                    rules={[{ required: true, message: '請輸入庫存數量' }]}
                  >
                    <InputNumber
                      min={0}
                      placeholder="0"
                      size="large"
                      className="form-input-number"
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="safetyStock" label="安全庫存">
                    <InputNumber
                      min={0}
                      placeholder="0"
                      size="large"
                      className="form-input-number"
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="stockUnit" label="庫存單位" initialValue="個">
                    <Select size="large" className="form-select">
                      <Option value="個">個</Option>
                      <Option value="件">件</Option>
                      <Option value="組">組</Option>
                      <Option value="箱">箱</Option>
                      <Option value="公斤">公斤</Option>
                      <Option value="公升">公升</Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
            </Card>
          </TabPane>

          {/* 描述教格標籤頁 */}
          <TabPane
            tab={
              <span>
                <FileTextOutlined />
                描述教格
              </span>
            }
            key="specs"
          >
            <Card className="form-section-card" title="商品規格與屬性">
              <div className="specifications-section">
                <div className="section-header">
                  <h4>商品規格</h4>
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    onClick={addSpecification}
                    className="add-button"
                  >
                    新增規格
                  </Button>
                </div>

                {specifications.length === 0 ? (
                  <div className="empty-state">
                    <p>尚未添加任何商品規格</p>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={addSpecification}
                    >
                      添加第一個規格
                    </Button>
                  </div>
                ) : (
                  <div className="specifications-list">
                    {specifications.map((spec, index) => (
                      <Card
                        key={index}
                        className="specification-card"
                        size="small"
                      >
                        <Row gutter={16} align="middle">
                          <Col span={8}>
                            <Input
                              placeholder="規格名稱"
                              value={spec.title}
                              onChange={(e) =>
                                updateSpecification(index, 'title', e.target.value)
                              }
                              className="spec-input"
                            />
                          </Col>
                          <Col span={6}>
                            <Input
                              placeholder="規格值"
                              value={spec.value}
                              onChange={(e) =>
                                updateSpecification(index, 'value', e.target.value)
                              }
                              className="spec-input"
                            />
                          </Col>
                          <Col span={4}>
                            <Input
                              placeholder="單位"
                              value={spec.unit}
                              onChange={(e) =>
                                updateSpecification(index, 'unit', e.target.value)
                              }
                              className="spec-input"
                            />
                          </Col>
                          <Col span={4}>
                            <InputNumber
                              placeholder="排序"
                              value={spec.sortOrder}
                              onChange={(value) =>
                                updateSpecification(index, 'sortOrder', value)
                              }
                              className="spec-input-number"
                              min={0}
                              style={{ width: '100%' }}
                            />
                          </Col>
                          <Col span={2}>
                            <Button
                              type="text"
                              danger
                              icon={<MinusCircleOutlined />}
                              onClick={() => removeSpecification(index)}
                              className="remove-button"
                            />
                          </Col>
                        </Row>
                      </Card>
                    ))}
                  </div>
                )}

                <Divider />

                <Form.Item name="specificationsNote" label="規格備註">
                  <TextArea
                    rows={2}
                    placeholder="添加規格相關的備註說明"
                    className="form-textarea"
                  />
                </Form.Item>
              </div>
            </Card>
          </TabPane>

          {/* 數目門檻價標籤頁 */}
          <TabPane
            tab={
              <span>
                <TagOutlined />
                數目門檻價
              </span>
            }
            key="tiers"
          >
            <Card className="form-section-card" title="數量階梯價格設定">
              <div className="price-tiers-section">
                <div className="section-header">
                  <h4>價格階梯</h4>
                  <div>
                    <span className="info-text">
                      基礎價格: NT$ {form.getFieldValue('basePrice') || 0}
                    </span>
                    <Button
                      type="dashed"
                      icon={<PlusOutlined />}
                      onClick={addPriceTier}
                      className="add-button"
                      style={{ marginLeft: 16 }}
                    >
                      新增階梯
                    </Button>
                  </div>
                </div>

                {priceTiers.length === 0 ? (
                  <div className="empty-state">
                    <p>尚未設定任何價格階梯</p>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={addPriceTier}
                    >
                      添加第一個價格階梯
                    </Button>
                  </div>
                ) : (
                  <div className="price-tiers-list">
                    {priceTiers.map((tier, index) => {
                      const basePrice = form.getFieldValue('basePrice') || 0;
                      const discount = calculateDiscount(basePrice, tier.tierPrice);

                      return (
                        <Card key={index} className="tier-card" size="small">
                          <Row gutter={16} align="middle">
                            <Col span={4}>
                              <div className="tier-label">門檻數量</div>
                              <InputNumber
                                placeholder="最小數量"
                                value={tier.minQuantity}
                                onChange={(value) =>
                                  updatePriceTier(index, 'minQuantity', value)
                                }
                                className="tier-input"
                                min={1}
                                style={{ width: '100%' }}
                              />
                            </Col>
                            <Col span={6}>
                              <div className="tier-label">階梯價格</div>
                              <InputNumber
                                placeholder="價格"
                                value={tier.tierPrice}
                                onChange={(value) =>
                                  updatePriceTier(index, 'tierPrice', value)
                                }
                                className="tier-input"
                                min={0}
                                style={{ width: '100%' }}
                                prefix="NT$"
                              />
                            </Col>
                            <Col span={4}>
                              <div className="tier-label">折扣</div>
                              <div className="discount-display">
                                <Tag color={discount > 0 ? 'green' : 'default'}>
                                  {discount}%
                                </Tag>
                              </div>
                            </Col>
                            <Col span={6}>
                              <div className="tier-label">生效日期</div>
                              <DatePicker
                                placeholder="選擇日期"
                                className="tier-datepicker"
                                style={{ width: '100%' }}
                                onChange={(_, dateString) =>
                                  updatePriceTier(index, 'effectiveDate', dateString)
                                }
                              />
                            </Col>
                            <Col span={2}>
                              <div className="tier-label">狀態</div>
                              <Switch
                                checked={tier.isActive}
                                onChange={(checked) =>
                                  updatePriceTier(index, 'isActive', checked)
                                }
                                className="tier-switch"
                              />
                            </Col>
                            <Col span={2}>
                              <Button
                                type="text"
                                danger
                                icon={<MinusCircleOutlined />}
                                onClick={() => removePriceTier(index)}
                                className="remove-button"
                                style={{ marginTop: 24 }}
                              />
                            </Col>
                          </Row>
                        </Card>
                      );
                    })}
                  </div>
                )}

                <Divider />

                <div className="tier-summary">
                  <h4>價格階梯摘要</h4>
                  <div className="summary-table">
                    <table className="summary-table-inner">
                      <thead>
                        <tr>
                          <th>數量門檻</th>
                          <th>單價</th>
                          <th>折扣</th>
                          <th>狀態</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>1+ 件</td>
                          <td>NT$ {form.getFieldValue('basePrice') || 0}</td>
                          <td>0%</td>
                          <td>
                            <Tag color="blue">標準價</Tag>
                          </td>
                        </tr>
                        {priceTiers
                          .filter((tier) => tier.isActive)
                          .sort((a, b) => a.minQuantity - b.minQuantity)
                          .map((tier, index) => {
                            const basePrice = form.getFieldValue('basePrice') || 0;
                            const discount = calculateDiscount(basePrice, tier.tierPrice);

                            return (
                              <tr key={index}>
                                <td>{tier.minQuantity}+ 件</td>
                                <td>NT$ {tier.tierPrice}</td>
                                <td>
                                  <Tag color={discount > 0 ? 'green' : 'default'}>
                                    {discount}%
                                  </Tag>
                                </td>
                                <td>
                                  <Tag color={tier.isActive ? 'success' : 'error'}>
                                    {tier.isActive ? '生效中' : '已停用'}
                                  </Tag>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Card>
          </TabPane>

          {/* 媒體與文件標籤頁 */}
          <TabPane
            tab={
              <span>
                <PictureOutlined />
                媒體與文件
              </span>
            }
            key="media"
          >
            <Card className="form-section-card" title="商品媒體">
              <div className="media-section">
                <Form.Item label="商品主圖">
                  <Upload
                    listType="picture-card"
                    fileList={fileList}
                    onChange={({ fileList }) => setFileList(fileList)}
                    beforeUpload={() => false}
                    className="image-upload"
                  >
                    {fileList.length >= 5 ? null : (
                      <div>
                        <UploadOutlined />
                        <div style={{ marginTop: 8 }}>上傳圖片</div>
                      </div>
                    )}
                  </Upload>
                  <div className="upload-hint">
                    建議尺寸: 800x800px，最多上傳5張圖片
                  </div>
                </Form.Item>

                <Form.Item label="商品圖集">
                  <Upload
                    listType="picture"
                    fileList={[]}
                    className="gallery-upload"
                  >
                    <Button icon={<UploadOutlined />}>上傳圖集</Button>
                  </Upload>
                </Form.Item>

                <Form.Item label="規格文件">
                  <Upload>
                    <Button icon={<UploadOutlined />}>上傳PDF文件</Button>
                  </Upload>
                </Form.Item>

                <Form.Item label="使用說明">
                  <Upload>
                    <Button icon={<UploadOutlined />}>上載說明文件</Button>
                  </Upload>
                </Form.Item>
              </div>
            </Card>
          </TabPane>

          {/* 進階設定標籤頁 */}
          <TabPane
            tab={
              <span>
                <SettingOutlined />
                進階設定
              </span>
            }
            key="advanced"
          >
            <Card className="form-section-card" title="進階設定">
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item
                    name="status"
                    label="商品狀態"
                    initialValue="draft"
                  >
                    <Select size="large" className="form-select">
                      <Option value="draft">草稿</Option>
                      <Option value="active">上架</Option>
                      <Option value="paused">暫停</Option>
                      <Option value="closed">關閉</Option>
                      <Option value="archived">已歸檔</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="visibility" label="可見性" initialValue="public">
                    <Select size="large" className="form-select">
                      <Option value="public">公開</Option>
                      <Option value="private">私有</Option>
                      <Option value="group">群組可見</Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item name="publishDate" label="上架時間">
                    <DatePicker
                      showTime
                      format="YYYY-MM-DD HH:mm"
                      style={{ width: '100%' }}
                      size="large"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="unpublishDate" label="下架時間">
                    <DatePicker
                      showTime
                      format="YYYY-MM-DD HH:mm"
                      style={{ width: '100%' }}
                      size="large"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item name="tags" label="商品標籤">
                <Select
                  mode="tags"
                  placeholder="輸入標籤後按Enter"
                  size="large"
                  className="form-select"
                >
                  <Option value="熱銷">熱銷</Option>
                  <Option value="新品">新品</Option>
                  <Option value="特價">特價</Option>
                  <Option value="推薦">推薦</Option>
                  <Option value="有機">有機</Option>
                  <Option value="在地">在地</Option>
                </Select>
              </Form.Item>

              <Divider />

              <Form.Item label="SEO設定">
                <Form.Item name="seoTitle" label="SEO標題">
                  <Input placeholder="SEO標題" className="form-input" />
                </Form.Item>
                <Form.Item name="seoDescription" label="SEO描述">
                  <TextArea
                    rows={2}
                    placeholder="SEO描述"
                    className="form-textarea"
                  />
                </Form.Item>
                <Form.Item name="seoKeywords" label="SEO關鍵字">
                  <Input placeholder="關鍵字用逗號分隔" className="form-input" />
                </Form.Item>
              </Form.Item>
            </Card>
          </TabPane>
        </Tabs>

        <div className="form-actions">
          <Space>
            <Button onClick={() => form.resetFields()} size="large">
              重置
            </Button>
            <Button
              type="primary"
              onClick={handleSubmit}
              loading={loading}
              size="large"
              className="submit-button"
            >
              儲存商品
            </Button>
          </Space>
        </div>
      </Form>
    </div>
  );
};

export default EnhancedProductForm;