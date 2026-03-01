/**
 * 業務智能工具函數 - 團購進度追蹤與分析
 * 
 * 提供團購進度數據生成、統計指標計算等功能
 * 用於商敏集購進度追蹤儀表板
 */

/**
 * 團購進度數據接口
 */
export interface GroupPurchaseProgress {
  id: string;
  productName: string;
  supplier: string;
  targetQuantity: number;
  currentQuantity: number;
  progress: number;
  deadline: string;
  status: 'active' | 'completed' | 'cancelled';
  revenue: number;
  participants: number;
}

/**
 * 進度統計指標接口
 */
export interface ProgressMetrics {
  totalActive: number;
  totalCompleted: number;
  totalRevenue: number;
  avgProgress: number;
  topPerforming: GroupPurchaseProgress[];
}

/**
 * 生成模擬團購進度數據
 * @param count 生成數據的數量 (默認: 20)
 * @returns 團購進度數據數組
 */
export function generateMockProgressData(count: number = 20): GroupPurchaseProgress[] {
  const products = [
    '有機蘋果 5kg', '新鮮雞蛋 30顆', '台灣米 10kg', '橄欖油 1L', 
    '蜂蜜 500g', '咖啡豆 1kg', '茶葉 250g', '冷凍海鮮組合',
    '有機蔬菜箱', '手工麵條 5包', '醬油禮盒', '堅果禮盒',
    '水果禮籃', '年菜組合', '烤肉套餐', '火鍋食材組'
  ];
  
  const suppliers = [
    '有機農場直送', '海鮮批發商', '食品進口商', '本地生產者', '精品食材店'
  ];
  
  const data: GroupPurchaseProgress[] = [];
  const now = new Date();
  
  for (let i = 0; i < count; i++) {
    const productIndex = i % products.length;
    const supplierIndex = i % suppliers.length;
    
    const targetQuantity = [50, 100, 150, 200, 300][Math.floor(Math.random() * 5)];
    const currentQuantity = Math.floor(Math.random() * targetQuantity * 1.2);
    const progress = Math.min(100, Math.floor((currentQuantity / targetQuantity) * 100));
    
    const statuses: Array<GroupPurchaseProgress['status']> = ['active', 'completed', 'cancelled'];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    
    const deadline = new Date(now);
    deadline.setDate(deadline.getDate() + Math.floor(Math.random() * 30) + 1);
    
    const pricePerUnit = [299, 499, 699, 899, 1299][Math.floor(Math.random() * 5)];
    const participants = Math.floor(Math.random() * 50) + 5;
    const revenue = Math.round(currentQuantity * pricePerUnit);
    
    data.push({
      id: `purchase_${i + 1}`,
      productName: products[productIndex],
      supplier: suppliers[supplierIndex],
      targetQuantity,
      currentQuantity,
      progress,
      deadline: deadline.toISOString().split('T')[0],
      status,
      revenue,
      participants
    });
  }
  
  return data;
}

/**
 * 計算團購進度統計指標
 * @param progressData 團購進度數據數組
 * @returns 統計指標對象
 */
export function calculateProgressMetrics(progressData: GroupPurchaseProgress[]): ProgressMetrics {
  if (progressData.length === 0) {
    return {
      totalActive: 0,
      totalCompleted: 0,
      totalRevenue: 0,
      avgProgress: 0,
      topPerforming: []
    };
  }
  
  const totalActive = progressData.filter(p => p.status === 'active').length;
  const totalCompleted = progressData.filter(p => p.status === 'completed').length;
  
  const totalRevenue = progressData.reduce((sum, p) => sum + p.revenue, 0);
  
  const totalProgress = progressData.reduce((sum, p) => sum + p.progress, 0);
  const avgProgress = Math.round((totalProgress / progressData.length) * 10) / 10;
  
  const topPerforming = [...progressData]
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3);
  
  return {
    totalActive,
    totalCompleted,
    totalRevenue,
    avgProgress,
    topPerforming
  };
}

