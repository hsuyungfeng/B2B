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
  productId: string;
  productName: string;
  supplierId: string;
  supplierName: string;
  leaderId: string;
  leaderName: string;
  category: string;
  targetQuantity: number;          // 目標數量
  currentQuantity: number;         // 當前已達成數量
  progressPercentage: number;      // 進度百分比 (0-100)
  status: 'pending' | 'active' | 'completed' | 'cancelled' | 'expired';
  startDate: string;               // 開始日期 (ISO格式)
  endDate: string;                 // 結束日期 (ISO格式)
  daysRemaining: number;           // 剩餘天數
  basePrice: number;               // 基礎價格
  discountPrice?: number;          // 折扣價格 (如果適用)
  participants: number;            // 參與人數
  regions: string[];               // 覆蓋區域
  tags: string[];                  // 標籤
  createdAt: string;               // 創建時間
  updatedAt: string;               // 更新時間
}

/**
 * 進度統計指標接口
 */
export interface ProgressMetrics {
  totalPurchases: number;          // 總團購數量
  activePurchases: number;         // 進行中團購數量
  completedPurchases: number;      // 已完成團購數量
  averageProgress: number;         // 平均進度百分比
  totalParticipants: number;       // 總參與人數
  totalRevenue: number;            // 總收入
  averageCompletionTime: number;   // 平均完成時間 (天)
  successRate: number;             // 成功率 (%)
  
  // 按類別統計
  byCategory: {
    [category: string]: {
      count: number;
      averageProgress: number;
      totalParticipants: number;
    };
  };
  
  // 按供應商統計
  bySupplier: {
    [supplierId: string]: {
      supplierName: string;
      count: number;
      successRate: number;
      totalRevenue: number;
    };
  };
  
  // 按團購主統計
  byLeader: {
    [leaderId: string]: {
      leaderName: string;
      count: number;
      averageProgress: number;
      totalParticipants: number;
    };
  };
  
  // 時間序列數據 (最近30天)
  dailyProgress: Array<{
    date: string;
    newPurchases: number;
    completedPurchases: number;
    totalActive: number;
    averageProgress: number;
  }>;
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
    { id: 'sup1', name: '有機農場直送' },
    { id: 'sup2', name: '海鮮批發商' },
    { id: 'sup3', name: '食品進口商' },
    { id: 'sup4', name: '本地生產者' },
    { id: 'sup5', name: '精品食材店' }
  ];
  
  const leaders = [
    { id: 'ldr1', name: '張大明' },
    { id: 'ldr2', name: '李曉華' },
    { id: 'ldr3', name: '王建國' },
    { id: 'ldr4', name: '陳美麗' },
    { id: 'ldr5', name: '劉志強' }
  ];
  
  const categories = ['生鮮食品', '乾貨雜糧', '調味品', '飲品', '禮盒', '套餐組合'];
  const regions = ['台北市', '新北市', '桃園市', '台中市', '台南市', '高雄市'];
  const tags = ['熱門', '限時', '新手推薦', '高CP值', '季節限定', '廠商直送'];
  
  const data: GroupPurchaseProgress[] = [];
  const now = new Date();
  
  for (let i = 0; i < count; i++) {
    const productIndex = i % products.length;
    const supplier = suppliers[i % suppliers.length];
    const leader = leaders[i % leaders.length];
    const category = categories[i % categories.length];
    
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - Math.floor(Math.random() * 30));
    
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 7 + Math.floor(Math.random() * 21));
    
    const targetQuantity = [50, 100, 150, 200, 300][Math.floor(Math.random() * 5)];
    const currentQuantity = Math.floor(Math.random() * targetQuantity * 1.2);
    const progressPercentage = Math.min(100, Math.floor((currentQuantity / targetQuantity) * 100));
    
    const statuses: Array<GroupPurchaseProgress['status']> = ['pending', 'active', 'completed', 'cancelled', 'expired'];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    
    const daysRemaining = status === 'active' 
      ? Math.max(0, Math.floor((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;
    
    const basePrice = [299, 499, 699, 899, 1299, 1599][Math.floor(Math.random() * 6)];
    const discountPrice = Math.random() > 0.3 ? basePrice * 0.8 : undefined;
    
    const participants = Math.floor(Math.random() * 50) + 5;
    
    const regionCount = Math.floor(Math.random() * 3) + 1;
    const selectedRegions = [...new Set(
      Array(regionCount).fill(0).map(() => regions[Math.floor(Math.random() * regions.length)])
    )];
    
    const tagCount = Math.floor(Math.random() * 3) + 1;
    const selectedTags = [...new Set(
      Array(tagCount).fill(0).map(() => tags[Math.floor(Math.random() * tags.length)])
    )];
    
    const createdAt = new Date(startDate);
    createdAt.setHours(createdAt.getHours() - Math.floor(Math.random() * 24));
    
    const updatedAt = new Date(createdAt);
    updatedAt.setDate(updatedAt.getDate() + Math.floor(Math.random() * 7));
    
    data.push({
      id: `purchase_${i + 1}`,
      productId: `prod_${productIndex + 1}`,
      productName: products[productIndex],
      supplierId: supplier.id,
      supplierName: supplier.name,
      leaderId: leader.id,
      leaderName: leader.name,
      category,
      targetQuantity,
      currentQuantity,
      progressPercentage,
      status,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      daysRemaining,
      basePrice,
      discountPrice,
      participants,
      regions: selectedRegions,
      tags: selectedTags,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString()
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
      totalPurchases: 0,
      activePurchases: 0,
      completedPurchases: 0,
      averageProgress: 0,
      totalParticipants: 0,
      totalRevenue: 0,
      averageCompletionTime: 0,
      successRate: 0,
      byCategory: {},
      bySupplier: {},
      byLeader: {},
      dailyProgress: []
    };
  }
  
  // 基本統計
  const totalPurchases = progressData.length;
  const activePurchases = progressData.filter(p => p.status === 'active').length;
  const completedPurchases = progressData.filter(p => p.status === 'completed').length;
  
  const totalProgress = progressData.reduce((sum, p) => sum + p.progressPercentage, 0);
  const averageProgress = totalProgress / totalPurchases;
  
  const totalParticipants = progressData.reduce((sum, p) => sum + p.participants, 0);
  
  // 計算總收入 (假設每個參與者購買1單位)
  const totalRevenue = progressData.reduce((sum, p) => {
    const price = p.discountPrice || p.basePrice;
    return sum + (p.currentQuantity * price);
  }, 0);
  
  // 計算成功率 (已完成的團購比例)
  const successRate = (completedPurchases / totalPurchases) * 100;
  
  // 計算平均完成時間 (僅計算已完成的團購)
  const completedPurchasesData = progressData.filter(p => p.status === 'completed');
  let averageCompletionTime = 0;
  if (completedPurchasesData.length > 0) {
    const totalDays = completedPurchasesData.reduce((sum, p) => {
      const start = new Date(p.startDate);
      const end = new Date(p.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      return sum + days;
    }, 0);
    averageCompletionTime = totalDays / completedPurchasesData.length;
  }
  
  // 按類別統計
  const byCategory: ProgressMetrics['byCategory'] = {};
  progressData.forEach(purchase => {
    if (!byCategory[purchase.category]) {
      byCategory[purchase.category] = {
        count: 0,
        averageProgress: 0,
        totalParticipants: 0
      };
    }
    byCategory[purchase.category].count++;
    byCategory[purchase.category].totalParticipants += purchase.participants;
  });
  
  // 計算每個類別的平均進度
  Object.keys(byCategory).forEach(category => {
    const categoryPurchases = progressData.filter(p => p.category === category);
    const categoryProgress = categoryPurchases.reduce((sum, p) => sum + p.progressPercentage, 0);
    byCategory[category].averageProgress = categoryProgress / categoryPurchases.length;
  });
  
  // 按供應商統計
  const bySupplier: ProgressMetrics['bySupplier'] = {};
  progressData.forEach(purchase => {
    if (!bySupplier[purchase.supplierId]) {
      bySupplier[purchase.supplierId] = {
        supplierName: purchase.supplierName,
        count: 0,
        successRate: 0,
        totalRevenue: 0
      };
    }
    bySupplier[purchase.supplierId].count++;
    
    // 計算供應商收入
    const price = purchase.discountPrice || purchase.basePrice;
    bySupplier[purchase.supplierId].totalRevenue += purchase.currentQuantity * price;
  });
  
  // 計算每個供應商的成功率
  Object.keys(bySupplier).forEach(supplierId => {
    const supplierPurchases = progressData.filter(p => p.supplierId === supplierId);
    const completedCount = supplierPurchases.filter(p => p.status === 'completed').length;
    bySupplier[supplierId].successRate = (completedCount / supplierPurchases.length) * 100;
  });
  
  // 按團購主統計
  const byLeader: ProgressMetrics['byLeader'] = {};
  progressData.forEach(purchase => {
    if (!byLeader[purchase.leaderId]) {
      byLeader[purchase.leaderId] = {
        leaderName: purchase.leaderName,
        count: 0,
        averageProgress: 0,
        totalParticipants: 0
      };
    }
    byLeader[purchase.leaderId].count++;
    byLeader[purchase.leaderId].totalParticipants += purchase.participants;
  });
  
  // 計算每個團購主的平均進度
  Object.keys(byLeader).forEach(leaderId => {
    const leaderPurchases = progressData.filter(p => p.leaderId === leaderId);
    const leaderProgress = leaderPurchases.reduce((sum, p) => sum + p.progressPercentage, 0);
    byLeader[leaderId].averageProgress = leaderProgress / leaderPurchases.length;
  });
  
  // 生成最近30天的時間序列數據
  const dailyProgress: ProgressMetrics['dailyProgress'] = [];
  const now = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const dayPurchases = progressData.filter(p => {
      const purchaseDate = new Date(p.createdAt).toISOString().split('T')[0];
      return purchaseDate === dateStr;
    });
    
    const dayCompleted = progressData.filter(p => {
      if (p.status !== 'completed') return false;
      const completedDate = new Date(p.updatedAt).toISOString().split('T')[0];
      return completedDate === dateStr;
    });
    
    const activeOnDay = progressData.filter(p => {
      const startDate = new Date(p.startDate).toISOString().split('T')[0];
      const endDate = new Date(p.endDate).toISOString().split('T')[0];
      return dateStr >= startDate && dateStr <= endDate && p.status === 'active';
    });
    
    const dayProgress = activeOnDay.length > 0
      ? activeOnDay.reduce((sum, p) => sum + p.progressPercentage, 0) / activeOnDay.length
      : 0;
    
    dailyProgress.push({
      date: dateStr,
      newPurchases: dayPurchases.length,
      completedPurchases: dayCompleted.length,
      totalActive: activeOnDay.length,
      averageProgress: Math.round(dayProgress * 10) / 10
    });
  }
  
  return {
    totalPurchases,
    activePurchases,
    completedPurchases,
    averageProgress: Math.round(averageProgress * 10) / 10,
    totalParticipants,
    totalRevenue: Math.round(totalRevenue),
    averageCompletionTime: Math.round(averageCompletionTime * 10) / 10,
    successRate: Math.round(successRate * 10) / 10,
    byCategory,
    bySupplier,
    byLeader,
    dailyProgress
  };
}

/**
 * 獲取團購進度摘要信息
 * @param progressData 團購進度數據
 * @returns 摘要信息對象
 */
export function getProgressSummary(progressData: GroupPurchaseProgress[]) {
  const metrics = calculateProgressMetrics(progressData);
  
  return {
    overview: {
      total: metrics.totalPurchases,
      active: metrics.activePurchases,
      completed: metrics.completedPurchases,
      successRate: metrics.successRate
    },
    performance: {
      averageProgress: metrics.averageProgress,
      totalParticipants: metrics.totalParticipants,
      totalRevenue: metrics.totalRevenue
    },
    topCategories: Object.entries(metrics.byCategory)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([category, data]) => ({ category, ...data })),
    topSuppliers: Object.entries(metrics.bySupplier)
      .sort((a, b) => b[1].totalRevenue - a[1].totalRevenue)
      .slice(0, 5)
      .map(([supplierId, data]) => ({ supplierId, ...data })),
    topLeaders: Object.entries(metrics.byLeader)
      .sort((a, b) => b[1].totalParticipants - a[1].totalParticipants)
      .slice(0, 5)
      .map(([leaderId, data]) => ({ leaderId, ...data }))
  };
}

/**
 * 過濾團購進度數據
 * @param data 團購進度數據數組
 * @param filters 過濾條件
 * @returns 過濾後的數據
 */
export function filterProgressData(
  data: GroupPurchaseProgress[],
  filters: {
    status?: GroupPurchaseProgress['status'] | 'all';
    category?: string;
    supplierId?: string;
    leaderId?: string;
    minProgress?: number;
    maxProgress?: number;
    dateRange?: { start: string; end: string };
  }
): GroupPurchaseProgress[] {
  return data.filter(purchase => {
    // 狀態過濾
    if (filters.status && filters.status !== 'all' && purchase.status !== filters.status) {
      return false;
    }
    
    // 類別過濾
    if (filters.category && purchase.category !== filters.category) {
      return false;
    }
    
    // 供應商過濾
    if (filters.supplierId && purchase.supplierId !== filters.supplierId) {
      return false;
    }
    
    // 團購主過濾
    if (filters.leaderId && purchase.leaderId !== filters.leaderId) {
      return false;
    }
    
    // 進度範圍過濾
    if (filters.minProgress !== undefined && purchase.progressPercentage < filters.minProgress) {
      return false;
    }
    
    if (filters.maxProgress !== undefined && purchase.progressPercentage > filters.maxProgress) {
      return false;
    }
    
    // 日期範圍過濾
    if (filters.dateRange) {
      const purchaseDate = new Date(purchase.createdAt);
      const startDate = new Date(filters.dateRange.start);
      const endDate = new Date(filters.dateRange.end);
      
      if (purchaseDate < startDate || purchaseDate > endDate) {
        return false;
      }
    }
    
    return true;
  });
}