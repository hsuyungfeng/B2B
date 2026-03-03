/**
 * IndividualRevenueDetail 實體測試程式
 * 文檔與測試程式都放置在專案目錄 doc 下
 */

// 注意：此測試程式僅用於演示實體功能
// 實際使用時需要正確的導入路徑和 TypeScript 配置

// 模擬實體類和枚舉
enum OrderType {
  B2B = 'b2b',
  B2C = 'b2c',
}

enum UserRole {
  SUPER_ADMIN = 'super_admin',
  SUPPLIER = 'supplier',
  LEADER = 'leader',
  CONSUMER = 'consumer',
}

// 模擬 IndividualRevenueDetail 類的主要功能
class IndividualRevenueDetail {
  userId: string;
  userType: UserRole;
  orderId: string;
  orderType: OrderType;
  revenueAmount: string;
  calculatedFeeRate: string | null;
  calculatedFeeAmount: string | null;
  isIncludedInMonthlyFee: boolean;
  revenueDate: Date;

  constructor() {
    this.calculatedFeeRate = null;
    this.calculatedFeeAmount = null;
    this.isIncludedInMonthlyFee = true;
  }

  calculateFeeAmount(): number {
    const revenueNum = parseFloat(this.revenueAmount);
    const feeRateNum = this.calculatedFeeRate ? parseFloat(this.calculatedFeeRate) : 0.0035;
    
    // 月營業額低於 NT$1,000 免收費
    if (revenueNum < 1000.0) {
      return 0.0;
    }

    // 計算費用：營業額 × 費率
    const feeAmount = revenueNum * feeRateNum;
    return Math.round(feeAmount * 100) / 100;
  }

  isExemptedByRevenue(): boolean {
    const revenueNum = parseFloat(this.revenueAmount);
    return revenueNum < 1000.0;
  }

  isIncludedInMonthlyFeeCalculation(): boolean {
    return this.isIncludedInMonthlyFee;
  }

  excludeFromMonthlyFee(): void {
    this.isIncludedInMonthlyFee = false;
  }

  includeInMonthlyFee(): void {
    this.isIncludedInMonthlyFee = true;
  }

  getRevenueAmountValue(): number {
    return parseFloat(this.revenueAmount);
  }

  getCalculatedFeeRateValue(): number | null {
    return this.calculatedFeeRate ? parseFloat(this.calculatedFeeRate) : null;
  }

  getCalculatedFeeAmountValue(): number | null {
    return this.calculatedFeeAmount ? parseFloat(this.calculatedFeeAmount) : null;
  }

  getSummary(): string {
    const dateStr = this.revenueDate.toISOString().slice(0, 10);
    const revenueNum = this.getRevenueAmountValue();
    const feeAmount = this.getCalculatedFeeAmountValue();
    
    let summary = `[${this.userType}] ${dateStr} 營業額 ${revenueNum.toFixed(2)} TWD`;
    
    if (feeAmount !== null) {
      summary += ` (計算費用: ${feeAmount.toFixed(2)} TWD)`;
    }
    
    if (!this.isIncludedInMonthlyFee) {
      summary += ' [已排除於月費計算]';
    }
    
    return summary;
  }

  static createForSupplier(
    supplierId: string,
    orderId: string,
    orderType: OrderType,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
  ): IndividualRevenueDetail {
    const detail = new IndividualRevenueDetail();
    detail.userId = supplierId;
    detail.userType = UserRole.SUPPLIER;
    detail.orderId = orderId;
    detail.orderType = orderType;
    detail.revenueAmount = revenueAmount.toFixed(2);
    detail.revenueDate = revenueDate;

    if (feeRate !== undefined) {
      detail.calculatedFeeRate = feeRate.toFixed(4);
      const feeAmount = detail.calculateFeeAmount();
      detail.calculatedFeeAmount = feeAmount.toFixed(2);
    }

    return detail;
  }

  static createForLeader(
    leaderId: string,
    orderId: string,
    orderType: OrderType,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
  ): IndividualRevenueDetail {
    const detail = new IndividualRevenueDetail();
    detail.userId = leaderId;
    detail.userType = UserRole.LEADER;
    detail.orderId = orderId;
    detail.orderType = orderType;
    detail.revenueAmount = revenueAmount.toFixed(2);
    detail.revenueDate = revenueDate;

    if (feeRate !== undefined) {
      detail.calculatedFeeRate = feeRate.toFixed(4);
      const feeAmount = detail.calculateFeeAmount();
      detail.calculatedFeeAmount = feeAmount.toFixed(2);
    }

    return detail;
  }

  static createForB2COrder(
    userId: string,
    userType: UserRole,
    orderId: string,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
  ): IndividualRevenueDetail {
    const detail = new IndividualRevenueDetail();
    detail.userId = userId;
    detail.userType = userType;
    detail.orderId = orderId;
    detail.orderType = OrderType.B2C;
    detail.revenueAmount = revenueAmount.toFixed(2);
    detail.revenueDate = revenueDate;

    if (feeRate !== undefined) {
      detail.calculatedFeeRate = feeRate.toFixed(4);
      const feeAmount = detail.calculateFeeAmount();
      detail.calculatedFeeAmount = feeAmount.toFixed(2);
    }

    return detail;
  }
}

// 測試工廠方法
console.log('=== 測試 IndividualRevenueDetail 實體工廠方法 ===\n');

// 測試創建供應商營業額明細
const supplierDetail = IndividualRevenueDetail.createForSupplier(
  'supplier-uuid-123',
  'order-uuid-456',
  OrderType.B2B,
  5000.00,
  new Date('2025-01-15'),
  0.0035
);

console.log('1. 供應商營業額明細:');
console.log(`   - 用戶ID: ${supplierDetail.userId}`);
console.log(`   - 用戶類型: ${supplierDetail.userType}`);
console.log(`   - 訂單類型: ${supplierDetail.orderType}`);
console.log(`   - 營業額: ${supplierDetail.revenueAmount}`);
console.log(`   - 計算費率: ${supplierDetail.calculatedFeeRate}`);
console.log(`   - 計算費用: ${supplierDetail.calculatedFeeAmount}`);
console.log(`   - 是否計入月費: ${supplierDetail.isIncludedInMonthlyFee}`);
console.log();

// 測試創建團購主營業額明細
const leaderDetail = IndividualRevenueDetail.createForLeader(
  'leader-uuid-789',
  'order-uuid-456',
  OrderType.B2B,
  5000.00,
  new Date('2025-01-15'),
  0.0035
);

console.log('2. 團購主營業額明細:');
console.log(`   - 用戶ID: ${leaderDetail.userId}`);
console.log(`   - 用戶類型: ${leaderDetail.userType}`);
console.log(`   - 訂單類型: ${leaderDetail.orderType}`);
console.log(`   - 營業額: ${leaderDetail.revenueAmount}`);
console.log(`   - 計算費率: ${leaderDetail.calculatedFeeRate}`);
console.log(`   - 計算費用: ${leaderDetail.calculatedFeeAmount}`);
console.log();

// 測試創建B2C訂單營業額明細
const b2cDetail = IndividualRevenueDetail.createForB2COrder(
  'supplier-uuid-123',
  UserRole.SUPPLIER,
  'order-uuid-789',
  3000.00,
  new Date('2025-01-20'),
  0.0040
);

console.log('3. B2C訂單營業額明細:');
console.log(`   - 用戶ID: ${b2cDetail.userId}`);
console.log(`   - 用戶類型: ${b2cDetail.userType}`);
console.log(`   - 訂單類型: ${b2cDetail.orderType}`);
console.log(`   - 營業額: ${b2cDetail.revenueAmount}`);
console.log(`   - 計算費率: ${b2cDetail.calculatedFeeRate}`);
console.log(`   - 計算費用: ${b2cDetail.calculatedFeeAmount}`);
console.log();

// 測試業務方法
console.log('=== 測試 IndividualRevenueDetail 實體業務方法 ===\n');

// 測試計算費用方法
const revenueAmount = 5000.00;
const feeRate = 0.0035;
const expectedFee = revenueAmount * feeRate; // 17.50

console.log('4. 計算費用測試:');
console.log(`   - 營業額: ${revenueAmount}`);
console.log(`   - 費率: ${feeRate}`);
console.log(`   - 預期費用: ${expectedFee.toFixed(2)}`);
console.log(`   - 實體計算費用: ${supplierDetail.calculateFeeAmount().toFixed(2)}`);
console.log(`   - 是否匹配: ${Math.abs(supplierDetail.calculateFeeAmount() - expectedFee) < 0.01}`);
console.log();

// 測試免收費檢查
const lowRevenueDetail = IndividualRevenueDetail.create(
  'user-uuid-999',
  UserRole.SUPPLIER,
  'order-uuid-999',
  OrderType.B2B,
  800.00, // 低於 NT$1,000
  new Date('2025-01-15'),
  0.0035
);

console.log('5. 免收費檢查測試:');
console.log(`   - 營業額: ${lowRevenueDetail.revenueAmount}`);
console.log(`   - 是否免收費: ${lowRevenueDetail.isExemptedByRevenue()}`);
console.log(`   - 計算費用: ${lowRevenueDetail.calculateFeeAmount().toFixed(2)}`);
console.log();

// 測試排除於月費計算
console.log('6. 月費計算排除測試:');
console.log(`   - 原始是否計入月費: ${supplierDetail.isIncludedInMonthlyFeeCalculation()}`);
supplierDetail.excludeFromMonthlyFee();
console.log(`   - 排除後是否計入月費: ${supplierDetail.isIncludedInMonthlyFeeCalculation()}`);
supplierDetail.includeInMonthlyFee();
console.log(`   - 重新包含後是否計入月費: ${supplierDetail.isIncludedInMonthlyFeeCalculation()}`);
console.log();

// 測試摘要方法
console.log('7. 摘要方法測試:');
console.log(`   - 供應商摘要: ${supplierDetail.getSummary()}`);
console.log(`   - 團購主摘要: ${leaderDetail.getSummary()}`);
console.log(`   - 低營業額摘要: ${lowRevenueDetail.getSummary()}`);
console.log();

// 測試數值獲取方法
console.log('8. 數值獲取方法測試:');
console.log(`   - 營業額數值: ${supplierDetail.getRevenueAmountValue()}`);
console.log(`   - 費率數值: ${supplierDetail.getCalculatedFeeRateValue()}`);
console.log(`   - 費用數值: ${supplierDetail.getCalculatedFeeAmountValue()}`);
console.log();

// 測試唯一約束
console.log('9. 唯一約束說明:');
console.log('   - 每個訂單對每個用戶只計算一次營業額');
console.log('   - 實現方式: @Unique(["orderId", "userId"])');
console.log('   - 業務意義: 防止重複計算同一訂單的營業額');
console.log();

// 測試索引
console.log('10. 索引說明:');
console.log('   - idx_user_id: 加速按用戶查詢');
console.log('   - idx_revenue_date: 加速按日期查詢');
console.log('   - idx_order_id: 加速按訂單查詢');
console.log('   - idx_user_type: 加速按用戶類型查詢');
console.log();

console.log('=== 測試完成 ===');