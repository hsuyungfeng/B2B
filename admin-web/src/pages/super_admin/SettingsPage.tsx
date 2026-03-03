import { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Button, message, Space, Row, Col } from 'antd';
import { SaveOutlined, ReloadOutlined, SettingOutlined, DollarOutlined, ShopOutlined, MailOutlined, FileTextOutlined } from '@ant-design/icons';
import { settingsApi } from '../../services/api';

interface PlatformSettings {
  platformFeeRate: number;
  bonusRate: number;
  invitationBonusAmount: number;
  orderConfirmDays: number;
  maxPickupRadiusKm: number;
  contactEmail: string;
  contactPhone: string;
  termsUrl: string;
  privacyUrl: string;
}

const defaultSettings: PlatformSettings = {
  platformFeeRate: 0.05,
  bonusRate: 0.01,
  invitationBonusAmount: 100,
  orderConfirmDays: 7,
  maxPickupRadiusKm: 5,
  contactEmail: 'support@b2bc.com',
  contactPhone: '',
  termsUrl: '',
  privacyUrl: '',
};

function SettingsCard({ 
  title, 
  icon, 
  color, 
  children 
}: { 
  title: string; 
  icon: React.ReactNode; 
  color: string;
  children: React.ReactNode; 
}) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 16,
      border: '1px solid #f1f5f9',
      overflow: 'hidden',
      marginBottom: 20,
    }}>
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid #f1f5f9',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        background: `${color}08`,
      }}>
        <div style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: `${color}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: color,
          fontSize: 18,
        }}>
          {icon}
        </div>
        <span style={{ fontWeight: 600, color: '#1e293b', fontSize: 16 }}>{title}</span>
      </div>
      <div style={{ padding: 24 }}>
        {children}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const { data } = await settingsApi.getAll();
      const settings: Record<string, string> = {};
      data.forEach((s: { key: string; value: string }) => {
        settings[s.key] = s.value;
      });
      form.setFieldsValue({
        platformFeeRate: parseFloat(settings.platformFeeRate) || defaultSettings.platformFeeRate,
        bonusRate: parseFloat(settings.bonusRate) || defaultSettings.bonusRate,
        invitationBonusAmount: parseFloat(settings.invitationBonusAmount) || defaultSettings.invitationBonusAmount,
        orderConfirmDays: parseInt(settings.orderConfirmDays) || defaultSettings.orderConfirmDays,
        maxPickupRadiusKm: parseFloat(settings.maxPickupRadiusKm) || defaultSettings.maxPickupRadiusKm,
        contactEmail: settings.contactEmail || defaultSettings.contactEmail,
        contactPhone: settings.contactPhone || defaultSettings.contactPhone,
        termsUrl: settings.termsUrl || defaultSettings.termsUrl,
        privacyUrl: settings.privacyUrl || defaultSettings.privacyUrl,
      });
    } catch (error) {
      message.error('載入設定失敗');
      form.setFieldsValue(defaultSettings);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const values = await form.validateFields();
      const settingsList = Object.entries(values).map(([key, value]) => ({
        key,
        value: String(value),
      }));
      await settingsApi.updateAll(settingsList);
      message.success('設定已儲存');
    } catch (error) {
      message.error('儲存失敗');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ 
        marginBottom: 24,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div>
          <h2 style={{ margin: 0, color: '#1e293b', fontWeight: 700 }}>
            <SettingOutlined style={{ marginRight: 12, color: '#8b5cf6' }} />
            平台設定
          </h2>
          <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 14 }}>
            設定平台費用、訂單規則與聯絡資訊
          </p>
        </div>
        <Space>
          <Button 
            icon={<ReloadOutlined />} 
            onClick={loadSettings} 
            loading={loading}
            style={{ borderRadius: 8 }}
          >
            重新載入
          </Button>
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            onClick={handleSave} 
            loading={saving}
            style={{
              borderRadius: 8,
              background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
              border: 'none',
              boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)',
            }}
          >
            儲存設定
          </Button>
        </Space>
      </div>

      <Form form={form} layout="vertical" initialValues={defaultSettings}>
        <SettingsCard title="費用設定" icon={<DollarOutlined />} color="#8b5cf6">
          <Row gutter={[24, 16]}>
            <Col span={8}>
              <Form.Item
                name="platformFeeRate"
                label="平台服務費率"
                tooltip="每筆訂單收取的平台服務費比例"
                rules={[{ required: true, message: '請輸入費率' }]}
              >
                <InputNumber
                  min={0}
                  max={100}
                  step={1}
                  precision={2}
                  style={{ width: '100%', borderRadius: 8 }}
                  addonAfter="%"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="bonusRate"
                label="購物金回饋率"
                tooltip="消費者購物可獲得的購物金比例"
                rules={[{ required: true, message: '請輸入回饋率' }]}
              >
                <InputNumber
                  min={0}
                  max={100}
                  step={1}
                  precision={2}
                  style={{ width: '100%', borderRadius: 8 }}
                  addonAfter="%"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="invitationBonusAmount"
                label="邀請獎勵金額"
                tooltip="成功邀請團購主可獲得的購物金"
                rules={[{ required: true, message: '請輸入金額' }]}
              >
                <InputNumber min={0} precision={0} style={{ width: '100%', borderRadius: 8 }} addonAfter="元" />
              </Form.Item>
            </Col>
          </Row>
        </SettingsCard>

        <SettingsCard title="訂單設定" icon={<ShopOutlined />} color="#10b981">
          <Row gutter={[24, 16]}>
            <Col span={12}>
              <Form.Item
                name="orderConfirmDays"
                label="訂單自動確認天數"
                tooltip="訂單送達後自動確認的天數"
                rules={[{ required: true, message: '請輸入天數' }]}
              >
                <InputNumber min={1} max={30} precision={0} style={{ width: '100%', borderRadius: 8 }} addonAfter="天" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="maxPickupRadiusKm"
                label="取貨點最大半徑"
                tooltip="消費者可搜尋取貨點的最大距離"
                rules={[{ required: true, message: '請輸入距離' }]}
              >
                <InputNumber min={1} max={50} step={0.5} precision={1} style={{ width: '100%', borderRadius: 8 }} addonAfter="公里" />
              </Form.Item>
            </Col>
          </Row>
        </SettingsCard>

        <SettingsCard title="聯絡資訊" icon={<MailOutlined />} color="#f59e0b">
          <Row gutter={[24, 16]}>
            <Col span={12}>
              <Form.Item
                name="contactEmail"
                label="聯絡 Email"
                rules={[
                  { required: true, message: '請輸入 Email' },
                  { type: 'email', message: 'Email 格式不正確' },
                ]}
              >
                <Input placeholder="support@b2bc.com" style={{ borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="contactPhone" label="聯絡電話">
                <Input placeholder="請輸入聯絡電話" style={{ borderRadius: 8 }} />
              </Form.Item>
            </Col>
          </Row>
        </SettingsCard>

        <SettingsCard title="法律文件" icon={<FileTextOutlined />} color="#3b82f6">
          <Row gutter={[24, 16]}>
            <Col span={12}>
              <Form.Item name="termsUrl" label="服務條款 URL">
                <Input placeholder="https://example.com/terms" style={{ borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="privacyUrl" label="隱私權政策 URL">
                <Input placeholder="https://example.com/privacy" style={{ borderRadius: 8 }} />
              </Form.Item>
            </Col>
          </Row>
        </SettingsCard>
      </Form>
    </div>
  );
}
