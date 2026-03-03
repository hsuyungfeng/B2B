import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  BeforeInsert,
  BeforeUpdate,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import {
  FINANCIAL_PRECISION,
  ERROR_MESSAGES,
  MONTHLY_PLATFORM_FEE,
} from '../constants/finance.constants';

/**
 * 訂單類型枚舉
 * 定義訂單的不同類型
 */
export enum OrderType {
  B2B = 'b2b',
  B2C = 'b2c',
}

/**
 * 個別營業額明細實體
 * 用於記錄每個用戶的個別營業額明細，作為計算月平台費的基礎數據
 *
 * 業務規則：
 * 1. 每個訂單對每個用戶只計算一次營業額
 * 2. 營業額歸屬雙方都計入（供應商和團購主）
 * 3. 用於計算月平台費的基礎數據
 *
 * 唯一約束：每個訂單對每個用戶只計算一次營業額
 */
@Entity('individual_revenue_details')
@Unique(['orderId', 'userId'])
@Index('idx_individual_revenue_user_id', ['userId'])
@Index('idx_revenue_date', ['revenueDate'])
@Index('idx_order_id', ['orderId'])
@Index('idx_individual_revenue_user_type', ['userType'])
export class IndividualRevenueDetail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    name: 'user_type',
    type: 'enum',
    enum: UserRole,
    nullable: false,
  })
  userType: UserRole;

  @Column({ name: 'order_id', type: 'uuid', nullable: false })
  orderId: string;

  @Column({
    name: 'order_type',
    type: 'enum',
    enum: OrderType,
    nullable: false,
  })
  orderType: OrderType;

  @Column({
    name: 'revenue_amount',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: false,
  })
  revenueAmount: string;

  @Column({
    name: 'revenue_date',
    type: 'date',
    nullable: false,
  })
  revenueDate: Date;

  @Column({
    name: 'calculated_fee_rate',
    type: 'decimal',
    precision: 5,
    scale: 4,
    nullable: true,
  })
  calculatedFeeRate: string | null;

  @Column({
    name: 'calculated_fee_amount',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: true,
  })
  calculatedFeeAmount: string | null;

  @Column({
    name: 'is_included_in_monthly_fee',
    type: 'boolean',
    default: true,
  })
  isIncludedInMonthlyFee: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  validateIndividualRevenueDetail(): void {
    this.validateUserType();
    this.validateOrderType();
    this.validateRevenueAmount();
    this.validateRevenueDate();
    this.validateCalculatedFeeRate();
    this.validateCalculatedFeeAmount();
  }

  /**
   * 驗證用戶類型
   * 只有團購主和供應商需要記錄營業額明細
   * @throws 當用戶類型無效時拋出錯誤
   */
  private validateUserType(): void {
    if (
      this.userType !== UserRole.LEADER &&
      this.userType !== UserRole.SUPPLIER
    ) {
      throw new Error('只有團購主和供應商需要記錄營業額明細');
    }
  }

  /**
   * 驗證訂單類型
   * @throws 當訂單類型無效時拋出錯誤
   */
  private validateOrderType(): void {
    if (!Object.values(OrderType).includes(this.orderType)) {
      throw new Error(`無效的訂單類型: ${this.orderType}`);
    }
  }

  /**
   * 驗證營業額
   * 營業額必須為正數
   * @throws 當營業額無效時拋出錯誤
   */
  private validateRevenueAmount(): void {
    const revenueNum = parseFloat(this.revenueAmount);

    if (isNaN(revenueNum)) {
      throw new Error('營業額必須為有效數字');
    }

    if (revenueNum <= 0) {
      throw new Error('營業額必須為正數');
    }
  }

  /**
   * 驗證營業額日期
   * 營業額日期不能是未來日期
   * @throws 當營業額日期無效時拋出錯誤
   */
  private validateRevenueDate(): void {
    if (!this.revenueDate) {
      throw new Error('營業額日期不能為空');
    }

    const revenueDate = new Date(this.revenueDate);
    if (isNaN(revenueDate.getTime())) {
      throw new Error('營業額日期必須是有效日期');
    }

    // 檢查是否為未來日期
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (revenueDate > today) {
      throw new Error('營業額日期不能是未來日期');
    }
  }

  /**
   * 驗證計算費率
   * 費率必須在 0.0035 到 0.0070 之間（0.35% 到 0.70%），或為 null
   * @throws 當費率無效時拋出錯誤
   */
  private validateCalculatedFeeRate(): void {
    if (!this.calculatedFeeRate) {
      return; // 允許為 null
    }

    const feeRateNum = parseFloat(this.calculatedFeeRate);

    if (isNaN(feeRateNum)) {
      throw new Error('計算費率必須為有效數字');
    }

    if (
      feeRateNum < MONTHLY_PLATFORM_FEE.FEE_RATE.MIN ||
      feeRateNum > MONTHLY_PLATFORM_FEE.FEE_RATE.MAX
    ) {
      throw new Error(
        ERROR_MESSAGES.INVALID_FEE_RATE(
          MONTHLY_PLATFORM_FEE.FEE_RATE.MIN,
          MONTHLY_PLATFORM_FEE.FEE_RATE.MAX,
        ),
      );
    }
  }

  /**
   * 驗證計算費用
   * 費用金額必須為非負數，或為 null
   * @throws 當費用金額無效時拋出錯誤
   */
  private validateCalculatedFeeAmount(): void {
    if (!this.calculatedFeeAmount) {
      return; // 允許為 null
    }

    const feeAmountNum = parseFloat(this.calculatedFeeAmount);

    if (isNaN(feeAmountNum)) {
      throw new Error('計算費用必須為有效數字');
    }

    if (feeAmountNum < 0) {
      throw new Error(ERROR_MESSAGES.INVALID_FEE_AMOUNT);
    }

    // 如果費率存在，驗證費用金額是否與營業額和費率一致
    if (this.calculatedFeeRate) {
      const expectedFeeAmount = this.calculateFeeAmount();
      if (Math.abs(feeAmountNum - expectedFeeAmount) > 0.01) {
        throw new Error(
          `計算費用不一致。預期金額: ${expectedFeeAmount.toFixed(2)}, 實際金額: ${feeAmountNum.toFixed(2)}`,
        );
      }
    }
  }

  /**
   * 計算平台費用
   * 根據營業額和費率計算平台費用
   * 月營業額低於 NT$1,000 免收費
   * @returns 計算出的平台費用
   */
  calculateFeeAmount(): number {
    const revenueNum = parseFloat(this.revenueAmount);
    const feeRateNum = this.calculatedFeeRate
      ? parseFloat(this.calculatedFeeRate)
      : MONTHLY_PLATFORM_FEE.FEE_RATE.DEFAULT;

    // 月營業額低於 NT$1,000 免收費
    if (revenueNum < MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD) {
      return 0.0;
    }

    // 計算費用：營業額 × 費率
    const feeAmount = revenueNum * feeRateNum;

    // 四捨五入到小數點後兩位
    return Math.round(feeAmount * 100) / 100;
  }

  /**
   * 設置計算費率並重新計算費用
   * @param feeRate 費率（0.0035 到 0.0070 之間）
   */
  setFeeRate(feeRate: number): void {
    if (
      feeRate < MONTHLY_PLATFORM_FEE.FEE_RATE.MIN ||
      feeRate > MONTHLY_PLATFORM_FEE.FEE_RATE.MAX
    ) {
      throw new Error(
        ERROR_MESSAGES.INVALID_FEE_RATE(
          MONTHLY_PLATFORM_FEE.FEE_RATE.MIN,
          MONTHLY_PLATFORM_FEE.FEE_RATE.MAX,
        ),
      );
    }

    this.calculatedFeeRate = feeRate.toFixed(4);
    this.updateCalculatedFeeAmount();
  }

  /**
   * 更新計算費用
   * 根據當前營業額和費率重新計算費用
   */
  updateCalculatedFeeAmount(): void {
    if (!this.calculatedFeeRate) {
      this.calculatedFeeAmount = null;
      return;
    }

    const feeAmount = this.calculateFeeAmount();
    this.calculatedFeeAmount = feeAmount.toFixed(FINANCIAL_PRECISION.SCALE);
  }

  /**
   * 檢查是否免收費
   * 月營業額低於 NT$1,000 免收費
   * @returns 是否免收費
   */
  isExemptedByRevenue(): boolean {
    const revenueNum = parseFloat(this.revenueAmount);
    return revenueNum < MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD;
  }

  /**
   * 檢查是否已計算費用
   * @returns 是否已計算費用
   */
  hasCalculatedFee(): boolean {
    return !!this.calculatedFeeAmount && !!this.calculatedFeeRate;
  }

  /**
   * 檢查是否計入月費
   * @returns 是否計入月費
   */
  isIncludedInMonthlyFeeCalculation(): boolean {
    return this.isIncludedInMonthlyFee;
  }

  /**
   * 排除於月費計算
   * 用於特殊情況下的營業額排除
   */
  excludeFromMonthlyFee(): void {
    this.isIncludedInMonthlyFee = false;
  }

  /**
   * 包含於月費計算
   * 用於重新包含已排除的營業額
   */
  includeInMonthlyFee(): void {
    this.isIncludedInMonthlyFee = true;
  }

  /**
   * 獲取營業額數值
   * @returns 營業額數值
   */
  getRevenueAmountValue(): number {
    return parseFloat(this.revenueAmount);
  }

  /**
   * 獲取計算費率數值
   * @returns 計算費率數值
   */
  getCalculatedFeeRateValue(): number | null {
    return this.calculatedFeeRate ? parseFloat(this.calculatedFeeRate) : null;
  }

  /**
   * 獲取計算費用數值
   * @returns 計算費用數值
   */
  getCalculatedFeeAmountValue(): number | null {
    return this.calculatedFeeAmount
      ? parseFloat(this.calculatedFeeAmount)
      : null;
  }

  /**
   * 獲取營業額摘要
   * 用於日誌記錄和顯示
   * @returns 營業額摘要字符串
   */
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

  /**
   * 創建新的個別營業額明細記錄
   * 工廠方法，用於創建標準化的營業額明細記錄
   * @param userId 用戶ID
   * @param userType 用戶類型
   * @param orderId 訂單ID
   * @param orderType 訂單類型
   * @param revenueAmount 營業額金額
   * @param revenueDate 營業額日期
   * @param feeRate 費率（可選，預設 0.0035）
   * @param isIncludedInMonthlyFee 是否計入月費（預設 true）
   * @returns 創建的個別營業額明細記錄
   */
  static create(
    userId: string,
    userType: UserRole,
    orderId: string,
    orderType: OrderType,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
    isIncludedInMonthlyFee: boolean = true,
  ): IndividualRevenueDetail {
    const detail = new IndividualRevenueDetail();
    detail.userId = userId;
    detail.userType = userType;
    detail.orderId = orderId;
    detail.orderType = orderType;
    detail.revenueAmount = revenueAmount.toFixed(FINANCIAL_PRECISION.SCALE);
    detail.revenueDate = revenueDate;
    detail.isIncludedInMonthlyFee = isIncludedInMonthlyFee;

    if (feeRate !== undefined) {
      detail.setFeeRate(feeRate);
    }

    return detail;
  }

  /**
   * 創建供應商營業額明細
   * 工廠方法，用於創建供應商的營業額明細記錄
   * @param supplierId 供應商ID
   * @param orderId 訂單ID
   * @param orderType 訂單類型
   * @param revenueAmount 營業額金額
   * @param revenueDate 營業額日期
   * @param feeRate 費率（可選，預設 0.0035）
   * @returns 創建的供應商營業額明細記錄
   */
  static createForSupplier(
    supplierId: string,
    orderId: string,
    orderType: OrderType,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
  ): IndividualRevenueDetail {
    return IndividualRevenueDetail.create(
      supplierId,
      UserRole.SUPPLIER,
      orderId,
      orderType,
      revenueAmount,
      revenueDate,
      feeRate,
    );
  }

  /**
   * 創建團購主營業額明細
   * 工廠方法，用於創建團購主的營業額明細記錄
   * @param leaderId 團購主ID
   * @param orderId 訂單ID
   * @param orderType 訂單類型
   * @param revenueAmount 營業額金額
   * @param revenueDate 營業額日期
   * @param feeRate 費率（可選，預設 0.0035）
   * @returns 創建的團購主營業額明細記錄
   */
  static createForLeader(
    leaderId: string,
    orderId: string,
    orderType: OrderType,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
  ): IndividualRevenueDetail {
    return IndividualRevenueDetail.create(
      leaderId,
      UserRole.LEADER,
      orderId,
      orderType,
      revenueAmount,
      revenueDate,
      feeRate,
    );
  }

  /**
   * 創建B2B訂單營業額明細
   * 工廠方法，用於創建B2B訂單的營業額明細記錄
   * @param userId 用戶ID
   * @param userType 用戶類型
   * @param orderId 訂單ID
   * @param revenueAmount 營業額金額
   * @param revenueDate 營業額日期
   * @param feeRate 費率（可選，預設 0.0035）
   * @returns 創建的B2B訂單營業額明細記錄
   */
  static createForB2BOrder(
    userId: string,
    userType: UserRole,
    orderId: string,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
  ): IndividualRevenueDetail {
    return IndividualRevenueDetail.create(
      userId,
      userType,
      orderId,
      OrderType.B2B,
      revenueAmount,
      revenueDate,
      feeRate,
    );
  }

  /**
   * 創建B2C訂單營業額明細
   * 工廠方法，用於創建B2C訂單的營業額明細記錄
   * @param userId 用戶ID
   * @param userType 用戶類型
   * @param orderId 訂單ID
   * @param revenueAmount 營業額金額
   * @param revenueDate 營業額日期
   * @param feeRate 費率（可選，預設 0.0035）
   * @returns 創建的B2C訂單營業額明細記錄
   */
  static createForB2COrder(
    userId: string,
    userType: UserRole,
    orderId: string,
    revenueAmount: number,
    revenueDate: Date,
    feeRate?: number,
  ): IndividualRevenueDetail {
    return IndividualRevenueDetail.create(
      userId,
      userType,
      orderId,
      OrderType.B2C,
      revenueAmount,
      revenueDate,
      feeRate,
    );
  }
}
