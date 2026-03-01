import { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Upload, message, Row, Col, Divider, Statistic, Tag } from 'antd';
import { UserOutlined, BankOutlined, PhoneOutlined, HomeOutlined, SaveOutlined, UploadOutlined } from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';

interface SupplierProfile {
  companyName: string;
  taxId: string;
  address: string;
  contactPerson: string;
  phone: string;
  avatar: string;
  bankAccount: string;
  lineId: string;
}

const defaultProfile: SupplierProfile = {
  companyName: '',
  taxId: '',
  address: '',
  contactPerson: '',
  phone: '',
  avatar: '',
  bankAccount: '',
  lineId: '',
};

export default function ProfilePage() {
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<SupplierProfile>(defaultProfile);

  useEffect(() => {
    // 暫時使用模擬資料
    const mockProfile: SupplierProfile = {
      companyName: '台灣食品有限公司',
      taxId: '12345678',
      address: '台北市信義區信義路五段7號',
      contactPerson: '張經理',
      phone: '0912345678',
      avatar: '',
      bankAccount: '123-456-789012',
      lineId: 'taiwanfood',
    };
    setProfile(mockProfile);
    form.setFieldsValue(mockProfile);
  }, []);

  const handleSave = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      // TODO: 更新供應商個人資料 API
      // await usersApi.updateSupplierProfile(user?.id, values);
      setProfile(values);
      message.success('個人資料已更新');
    } catch (error) {
      message.error('更新失敗');
    } finally {
      setLoading(false);
    }
  };

  const uploadProps = {
    beforeUpload: (file: File) => {
      const isImage = file.type.startsWith('image/');
      if (!isImage) {
        message.error('只能上傳圖片檔案');
      }
      return isImage;
    },
    onChange: (info: any) => {
      if (info.file.status === 'done') {
        message.success(`${info.file.name} 上傳成功`);
        // TODO: 處理圖片上傳
      } else if (info.file.status === 'error') {
        message.error(`${info.file.name} 上傳失敗`);
      }
    },
  };

  return (
    <div>
      <Card title="個人資料">
        <Row gutter={24}>
          <Col span={16}>
            <Form form={form} layout="vertical">
              <Divider>基本資訊</Divider>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="companyName"
                    label="公司名稱"
                    rules={[{ required: true, message: '請輸入公司名稱' }]}
                  >
                    <Input prefix={<UserOutlined />} placeholder="請輸入公司名稱" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="taxId"
                    label="統一編號"
                    rules={[{ required: true, message: '請輸入統一編號' }]}
                  >
                    <Input placeholder="請輸入統一編號" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="address"
                label="公司地址"
                rules={[{ required: true, message: '請輸入公司地址' }]}
              >
                <Input prefix={<HomeOutlined />} placeholder="請輸入公司地址" />
              </Form.Item>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="contactPerson"
                    label="聯絡人"
                    rules={[{ required: true, message: '請輸入聯絡人' }]}
                  >
                    <Input placeholder="請輸入聯絡人姓名" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="phone"
                    label="聯絡電話"
                    rules={[{ required: true, message: '請輸入聯絡電話' }]}
                  >
                    <Input prefix={<PhoneOutlined />} placeholder="請輸入聯絡電話" />
                  </Form.Item>
                </Col>
              </Row>

              <Divider>金融資訊</Divider>
              <Form.Item
                name="bankAccount"
                label="銀行帳號"
                rules={[{ required: true, message: '請輸入銀行帳號' }]}
              >
                <Input prefix={<BankOutlined />} placeholder="請輸入銀行帳號" />
              </Form.Item>

              <Divider>其他資訊</Divider>
              <Form.Item name="lineId" label="Line ID">
                <Input placeholder="請輸入 Line ID" />
              </Form.Item>

              <Form.Item label="頭像">
                <Upload {...uploadProps}>
                  <Button icon={<UploadOutlined />}>上傳頭像</Button>
                </Upload>
              </Form.Item>

              <Form.Item>
                <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={loading}>
                  儲存變更
                </Button>
              </Form.Item>
            </Form>
          </Col>
          <Col span={8}>
            <Card title="帳戶狀態">
              <Statistic
                title="帳戶狀態"
                value={user?.status === 'active' ? '啟用' : '停用'}
                styles={{ content: { color: user?.status === 'active' ? '#3f8600' : '#cf1322' } }}
              />
              <Divider />
              <Statistic
                title="註冊時間"
                value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('zh-TW') : '-'}
              />
              <Divider />
              <div>
                <div style={{ marginBottom: 8 }}>聯絡資訊：</div>
                <Tag color="blue">{user?.email}</Tag>
                <Tag color="green">{profile.phone || '未設定'}</Tag>
              </div>
            </Card>
          </Col>
        </Row>
      </Card>
    </div>
  );
}