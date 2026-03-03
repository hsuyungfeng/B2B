import { useEffect, useState } from 'react';
import { List, Button, Tag, Typography, Empty } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import { notificationsApi } from '../../services/api';
import type { Notification } from '../../types';
import dayjs from 'dayjs';

const { Title } = Typography;

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await notificationsApi.my();
      setNotifications(data);
    } catch {
      console.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      loadNotifications();
    } catch {
      console.error('Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      loadNotifications();
    } catch {
      console.error('Failed to mark all as read');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={2}>通知中心</Title>
        <Button icon={<CheckOutlined />} onClick={handleMarkAllAsRead}>全部標記已讀</Button>
      </div>
      {notifications.length === 0 ? (
        <Empty description="暫無通知" />
      ) : (
        <List
          loading={loading}
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              style={{ 
                background: item.isRead ? '#fff' : '#f6ffed',
                padding: 16,
                borderRadius: 8,
                marginBottom: 8,
              }}
              actions={[
                !item.isRead && (
                  <Button size="small" onClick={() => handleMarkAsRead(item.id)}>
                    標記已讀
                  </Button>
                ),
              ]}
            >
              <List.Item.Meta
                title={
                  <span style={{ fontWeight: item.isRead ? 400 : 600 }}>
                    {item.title}
                    {!item.isRead && <Tag color="green" style={{ marginLeft: 8 }}>新</Tag>}
                  </span>
                }
                description={
                  <div>
                    <div>{item.message}</div>
                    <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>
                      {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')}
                    </div>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}
    </div>
  );
}
