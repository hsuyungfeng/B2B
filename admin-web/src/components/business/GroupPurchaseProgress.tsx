import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Progress, Table, Tag, Statistic, Typography, Space, Button } from 'antd';
import { 
  ShoppingOutlined, 
  CheckCircleOutlined, 
  DollarOutlined, 
  LineChartOutlined,
  FireOutlined,
  CalendarOutlined,
  TeamOutlined,
  TrophyOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import { GroupPurchaseProgress, ProgressMetrics, generateMockProgressData, calculateProgressMetrics } from '../../utils/businessIntelligence';
import './GroupPurchaseProgress.css';

const { Title, Text } = Typography;

interface GroupPurchaseProgressProps {
  showTitle?: boolean;
}

const GroupPurchaseProgressComponent: React.FC<GroupPurchaseProgressProps> = ({ showTitle = true }) => {
  const [data, setData] = useState<GroupPurchaseProgress[]>([]);
  const [metrics, setMetrics] = useState<ProgressMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setLoading(true);
    setTimeout(() => {
      const mockData = generateMockProgressData();
      const calculatedMetrics = calculateProgressMetrics(mockData);
      setData(mockData);
      setMetrics(calculatedMetrics);
      setLoading(false);
    }, 500);
  };

  return (
    <div className="group-purchase-progress">
      {/* 組件內容將在這裡添加 */}
    </div>
  );
};

export default GroupPurchaseProgressComponent;