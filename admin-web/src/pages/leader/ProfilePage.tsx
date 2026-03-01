import { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Upload, message, Row, Col, Divider, Statistic, Tag, InputNumber } from 'antd';
import { UserOutlined, BankOutlined, PhoneOutlined, SaveOutlined, UploadOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';

interface LeaderProfile {
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  rating: number;
  phone: string;
  avatar: string;
  lineId: string;
  bankAccount: string;
}

const defaultProfile: LeaderProfile = {
  name: '',
  area: '',
  latitude: 25.0330,
  longitude: 121.5654,
  radiusKm: 5.0,
  rating: 5.0,
  phone: '',
  avatar: '',
  lineId: '',
  bankAccount: '',
};

export default function ProfilePage() {
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<LeaderProfile>(defaultProfile);

  useEffect(() => {
    // 暫時使用模擬資料
    const mockProfile: LeaderProfile = {
      name: '張團購主',
      area: '台北市信義區',
      latitude: 25.0330,
      longitude: 121.5654,
      radiusKm: 5.0,
      rating: 4.8,
      phone: '0912345678',
      avatar: '',
      lineId: 'groupbuyer',
      bankAccount: '987-654-321098',
    };
    setProfile(mockProfile);
    form.setFieldsValue(mockProfile);
  }, []);

  const handleSave = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      // TODO: 更新團購主個人資料 API
      // await usersApi.updateLeaderProfile(user?.id, values);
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
                    name="name"
                    label="姓名"
                    rules={[{ required: true, message: '請輸入姓名' }]}
                  >
                    <Input prefix={<UserOutlined />} placeholder="請輸入姓名" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="area"
                    label="服務區域"
                    rules={[{ required: true, message: '請輸入服務區域' }]}
                  >
                    <Input placeholder="請輸入服務區域 (如：台北市信義區)" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="phone"
                    label="聯絡電話"
                    rules={[{ required: true, message: '請輸入聯絡電話' }]}
                  >
                    <Input prefix={<PhoneOutlined />} placeholder="請輸入聯絡電話" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lineId"
                    label="Line ID"
                  >
                    <Input placeholder="請輸入 Line ID" />
                  </Form.Item>
                </Col>
              </Row>

              <Divider>位置設定</Divider>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="latitude"
                    label="緯度"
                    rules={[{ required: true, message: '請輸入緯度' }]}
                  >
                    <InputNumber
                      min={-90}
                      max={90}
                      step={0.0001}
                      precision={6}
                      style={{ width: '100%' }}
                      placeholder="25.0330"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="longitude"
                    label="經度"
                    rules={[{ required: true, message: '請輸入經度' }]}
                  >
                    <InputNumber
                      min={-180}
                      max={180}
                      step={0.0001}
                      precision={6}
                      style={{ width: '100%' }}
                      placeholder="121.5654"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="radiusKm"
                label="服務半徑 (公里)"
                tooltip="消費者可搜尋您的最大距離"
                rules={[{ required: true, message: '請輸入服務半徑' }]}
              >
                <InputNumber
                  min={1}
                  max={50}
                  step={0.5}
                  precision={1}
                  style={{ width: '100%' }}
                  addonAfter="公里"
                />
              </Form.Item>

              <Divider>金融資訊</Divider>
              <Form.Item
                name="bankAccount"
                label="銀行帳號"
                rules={[{ required: true, message: '請輸入銀行帳號' }]}
              >
                <Input prefix={<BankOutlined />} placeholder="請輸入銀行帳號" />
              </Form.Item>

              <Divider>其他資訊</Divider>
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
                title="評分"
                value={profile.rating}
                precision={1}
                suffix="/5"
                styles={{ content: { color: profile.rating >= 4 ? '#3f8600' : profile.rating >= 3 ? '#faad14' : '#cf1322' } }}
              />
              <Divider />
              <Statistic
                title="服務半徑"
                value={profile.radiusKm}
                precision={1}
                suffix="公里"
              />
              <Divider />
              <div>
                <div style={{ marginBottom: 8 }}>聯絡資訊：</div>
                <Tag color="blue">{user?.email}</Tag>
                <Tag color="green">{profile.phone || '未設定'}</Tag>
                {profile.lineId && <Tag color="purple">Line: {profile.lineId}</Tag>}
              </div>
              <Divider />
              <div>
                <div style={{ marginBottom: 8 }}>位置：</div>
                <Tag icon={<EnvironmentOutlined />} color="red">
                  {profile.latitude.toFixed(4)}, {profile.longitude.toFixed(4)}
                </Tag>
                <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                  服務區域：{profile.area || '未設定'}
                </div>
              </div>
            </Card>
          </Col>
        </Row>
      </Card>
    </div>
  );
}