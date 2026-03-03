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
 * 月營業額彙總結算狀態枚舉
 * 定義月營業額彙總的不同結算狀態
 */
export enum MonthlyRevenueSummaryStatus {
  PENDING = 'pending', // 待結算
  CALCULATED = 'calculated', // 已計算
  FINALIZED = 'finalized', // 已定案
  ADJUSTED = 'adjusted', // 已調整
}

/**
 * 月營業額彙總實體
 * 用於彙總每個用戶的月營業額，作為計算月平台費的基礎數據
 *
 * 業務規則：
 * 1. 每個用戶每個月只有一筆彙總記錄
 * 2. 總營業額 = 計入月費的營業額 + 排除的營業額
 * 3. 月營業額低於 NT$1,000 免收費
 * 4. 費率範圍：0.35%-0.70%（預設 0.35%）
 *
 * 唯一約束：每個用戶每個月只能有一筆月營業額彙總記錄
 */
@Entity('monthly_revenue_summaries')
@Unique(['userId', 'month'])
@Index('idx_monthly_revenue_summary_user_id', ['userId'])
@Index('idx_monthly_revenue_summary_month', ['month'])
@Index('idx_monthly_revenue_summary_user_type', ['userType'])
@Index('idx_monthly_revenue_summary_status', ['status'])
export class MonthlyRevenueSummary {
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

  @Column({
    type: 'date',
    nullable: false,
  })
  month: Date;

  @Column({
    name: 'total_revenue',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    default: '0.00',
    nullable: false,
  })
  totalRevenue: string;

  @Column({
    name: 'included_revenue',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    default: '0.00',
    nullable: false,
  })
  includedRevenue: string;

  @Column({
    name: 'excluded_revenue',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    default: '0.00',
    nullable: false,
  })
  excludedRevenue: string;

  @Column({
    name: 'fee_rate',
    type: 'decimal',
    precision: 5,
    scale: 4,
    nullable: false,
  })
  feeRate: string;

  @Column({
    name: 'calculated_fee',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    default: '0.00',
    nullable: false,
  })
  calculatedFee: string;

  @Column({
    name: 'is_exempted',
    type: 'boolean',
    default: false,
    nullable: false,
  })
  isExempted: boolean;

  @Column({
    name: 'exemption_reason',
    type: 'text',
    nullable: true,
  })
  exemptionReason: string | null;

  @Column({
    type: 'enum',
    enum: MonthlyRevenueSummaryStatus,
    default: MonthlyRevenueSummaryStatus.PENDING,
  })
  status: MonthlyRevenueSummaryStatus;

  @Column({
    name: 'b2b_order_count',
    type: 'int',
    default: 0,
    nullable: false,
  })
  b2bOrderCount: number;

  @Column({
    name: 'b2c_order_count',
    type: 'int',
    default: 0,
    nullable: false,
  })
  b2cOrderCount: number;

  @Column({
    name: 'total_order_count',
    type: 'int',
    default: 0,
    nullable: false,
  })
  totalOrderCount: number;

  @Column({
    name: 'last_calculation_date',
    type: 'timestamp',
    nullable: true,
  })
  lastCalculationDate: Date | null;

  @Column({
    name: 'calculation_version',
    type: 'int',
    default: 1,
    nullable: false,
  })
  calculationVersion: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  validateMonthlyRevenueSummary(): void {
    this.validateUserType();
    this.validateMonth();
    this.validateRevenueAmounts();
    this.validateFeeRate();
    this.validateCalculatedFee();
    this.validateExemption();
    this.validateStatus();
  }

  /**
   * 驗證用戶類型
   * 只有團購主和供應商需要計算月營業額彙總
   * @throws 當用戶類型無效時拋出錯誤
   */
  private validateUserType(): void {
    if (
      this.userType !== UserRole.LEADER &&
      this.userType !== UserRole.SUPPLIER
    ) {
      throw new Error('只有團購主和供應商需要計算月營業額彙總');
    }
  }

  /**
   * 驗證月份
   * 月份必須是當月的第一天（YYYY-MM-01格式）
   * @throws 當月份無效時拋出錯誤
   */
  private validateMonth(): void {
    if (!this.month) {
      throw new Error('月份不能為空');
    }

    const monthDate = new Date(this.month);
    if (isNaN(monthDate.getTime())) {
      throw new Error('月份必須是有效日期');
    }

    // 檢查是否為當月的第一天
    if (monthDate.getDate() !== 1) {
      throw new Error('月份必須是當月的第一天（YYYY-MM-01格式）');
    }

    // 檢查月份是否為未來月份
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (monthDate > today) {
      throw new Error('月份不能是未來月份');
    }
  }

  /**
   * 驗證營業額金額
   * 營業額必須為非負數，且總營業額 = 計入月費的營業額 + 排除的營業額
   * @throws 當營業額無效時拋出錯誤
   */
  private validateRevenueAmounts(): void {
    const totalRevenueNum = parseFloat(this.totalRevenue);
    const includedRevenueNum = parseFloat(this.includedRevenue);
    const excludedRevenueNum = parseFloat(this.excludedRevenue);

    if (
      isNaN(totalRevenueNum) ||
      isNaN(includedRevenueNum) ||
      isNaN(excludedRevenueNum)
    ) {
      throw new Error('營業額必須為有效數字');
    }

    if (
      totalRevenueNum < 0 ||
      includedRevenueNum < 0 ||
      excludedRevenueNum < 0
    ) {
      throw new Error(ERROR_MESSAGES.INVALID_REVENUE_AMOUNT);
    }

    // 檢查總營業額是否等於計入月費的營業額 + 排除的營業額
    const expectedTotal = includedRevenueNum + excludedRevenueNum;
    if (Math.abs(totalRevenueNum - expectedTotal) > 0.01) {
      throw new Error(
        `總營業額不一致。預期: ${expectedTotal.toFixed(2)}, 實際: ${totalRevenueNum.toFixed(2)}`,
      );
    }
  }

  /**
   * 驗證費率
   * 費率必須在 0.0035 到 0.0070 之間（0.35% 到 0.70%）
   * @throws 當費率無效時拋出錯誤
   */
  private validateFeeRate(): void {
    const feeRateNum = parseFloat(this.feeRate);

    if (isNaN(feeRateNum)) {
      throw new Error('費率必須為有效數字');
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
   * 費用必須為非負數，且符合計入月費的營業額和費率的計算
   * @throws 當費用無效時拋出錯誤
   */
  private validateCalculatedFee(): void {
    const calculatedFeeNum = parseFloat(this.calculatedFee);

    if (isNaN(calculatedFeeNum)) {
      throw new Error('計算費用必須為有效數字');
    }

    if (calculatedFeeNum < 0) {
      throw new Error(ERROR_MESSAGES.INVALID_FEE_AMOUNT);
    }

    // 如果免收費，費用必須為0
    if (this.isExempted && calculatedFeeNum !== 0) {
      throw new Error('免收費狀態下，計算費用必須為0');
    }

    // 計算預期的費用金額
    const expectedFeeAmount = this.calculateFeeAmount();
    if (Math.abs(calculatedFeeNum - expectedFeeAmount) > 0.01) {
      throw new Error(
        `計算費用不一致。預期金額: ${expectedFeeAmount.toFixed(2)}, 實際金額: ${calculatedFeeNum.toFixed(2)}`,
      );
    }
  }

  /**
   * 驗證豁免狀態
   * 如果免收費，必須設置豁免原因
   * @throws 當豁免狀態無效時拋出錯誤
   */
  private validateExemption(): void {
    if (this.isExempted && !this.exemptionReason) {
      throw new Error('免收費狀態必須設置豁免原因');
    }

    // 如果計入月費的營業額低於閾值，應該自動免收費
    const includedRevenueNum = parseFloat(this.includedRevenue);
    if (
      includedRevenueNum < MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD &&
      !this.isExempted
    ) {
      throw new Error('計入月費的營業額低於閾值，必須設置為免收費');
    }
  }

  /**
   * 驗證狀態
   * 確保狀態轉換符合業務規則
   * @throws 當狀態無效時拋出錯誤
   */
  private validateStatus(): void {
    // 如果狀態為已計算或已定案，必須設置最後計算日期
    if (
      (this.status === MonthlyRevenueSummaryStatus.CALCULATED ||
        this.status === MonthlyRevenueSummaryStatus.FINALIZED) &&
      !this.lastCalculationDate
    ) {
      throw new Error('已計算或已定案狀態必須設置最後計算日期');
    }

    // 如果狀態為已定案，不能修改營業額數據
    if (this.status === MonthlyRevenueSummaryStatus.FINALIZED) {
      // 這裡可以添加額外的驗證邏輯，例如檢查是否已被月平台費使用
    }
  }

  /**
   * 計算平台費用
   * 根據計入月費的營業額和費率計算平台費用
   * 月營業額低於 NT$1,000 免收費
   * @returns 計算出的平台費用
   */
  calculateFeeAmount(): number {
    const includedRevenueNum = parseFloat(this.includedRevenue);
    const feeRateNum = parseFloat(this.feeRate);

    // 月營業額低於 NT$1,000 免收費
    if (includedRevenueNum < MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD) {
      return 0.0;
    }

    // 計算費用：計入月費的營業額 × 費率
    const feeAmount = includedRevenueNum * feeRateNum;

    // 四捨五入到小數點後兩位
    return Math.round(feeAmount * 100) / 100;
  }

  /**
   * 檢查是否免收費
   * 月營業額低於 NT$1,000 免收費
   * @returns 是否免收費
   */
  isExemptedByRevenue(): boolean {
    const includedRevenueNum = parseFloat(this.includedRevenue);
    return includedRevenueNum < MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD;
  }

  /**
   * 檢查是否已計算
   * @returns 是否已計算
   */
  isCalculated(): boolean {
    return this.status === MonthlyRevenueSummaryStatus.CALCULATED;
  }

  /**
   * 檢查是否已定案
   * @returns 是否已定案
   */
  isFinalized(): boolean {
    return this.status === MonthlyRevenueSummaryStatus.FINALIZED;
  }

  /**
   * 檢查是否待結算
   * @returns 是否待結算
   */
  isPending(): boolean {
    return this.status === MonthlyRevenueSummaryStatus.PENDING;
  }

  /**
   * 檢查是否已調整
   * @returns 是否已調整
   */
  isAdjusted(): boolean {
    return this.status === MonthlyRevenueSummaryStatus.ADJUSTED;
  }

  /**
   * 添加營業額
   * 用於累加營業額數據
   * @param revenueAmount 營業額金額
   * @param isIncluded 是否計入月費
   * @param orderType 訂單類型（B2B/B2C）
   */
  addRevenue(
    revenueAmount: number,
    isIncluded: boolean = true,
    orderType?: 'b2b' | 'b2c',
  ): void {
    if (this.isFinalized()) {
      throw new Error('已定案的月營業額彙總不能修改');
    }

    if (revenueAmount <= 0) {
      throw new Error('營業額金額必須為正數');
    }

    const totalRevenueNum = parseFloat(this.totalRevenue);
    const includedRevenueNum = parseFloat(this.includedRevenue);
    const excludedRevenueNum = parseFloat(this.excludedRevenue);

    // 更新營業額
    this.totalRevenue = (totalRevenueNum + revenueAmount).toFixed(
      FINANCIAL_PRECISION.SCALE,
    );

    if (isIncluded) {
      this.includedRevenue = (includedRevenueNum + revenueAmount).toFixed(
        FINANCIAL_PRECISION.SCALE,
      );
    } else {
      this.excludedRevenue = (excludedRevenueNum + revenueAmount).toFixed(
        FINANCIAL_PRECISION.SCALE,
      );
    }

    // 更新訂單計數
    this.totalOrderCount += 1;
    if (orderType === 'b2b') {
      this.b2bOrderCount += 1;
    } else if (orderType === 'b2c') {
      this.b2cOrderCount += 1;
    }

    // 重新計算費用
    this.recalculateFee();
  }

  /**
   * 扣除營業額
   * 用於處理退款或取消訂單
   * @param revenueAmount 營業額金額
   * @param isIncluded 是否計入月費
   * @param orderType 訂單類型（B2B/B2C）
   */
  deductRevenue(
    revenueAmount: number,
    isIncluded: boolean = true,
    orderType?: 'b2b' | 'b2c',
  ): void {
    if (this.isFinalized()) {
      throw new Error('已定案的月營業額彙總不能修改');
    }

    if (revenueAmount <= 0) {
      throw new Error('營業額金額必須為正數');
    }

    const totalRevenueNum = parseFloat(this.totalRevenue);
    const includedRevenueNum = parseFloat(this.includedRevenue);
    const excludedRevenueNum = parseFloat(this.excludedRevenue);

    // 檢查是否有足夠的營業額可以扣除
    if (isIncluded && includedRevenueNum < revenueAmount) {
      throw new Error('計入月費的營業額不足，無法扣除');
    }

    if (!isIncluded && excludedRevenueNum < revenueAmount) {
      throw new Error('排除的營業額不足，無法扣除');
    }

    // 更新營業額
    this.totalRevenue = (totalRevenueNum - revenueAmount).toFixed(
      FINANCIAL_PRECISION.SCALE,
    );

    if (isIncluded) {
      this.includedRevenue = (includedRevenueNum - revenueAmount).toFixed(
        FINANCIAL_PRECISION.SCALE,
      );
    } else {
      this.excludedRevenue = (excludedRevenueNum - revenueAmount).toFixed(
        FINANCIAL_PRECISION.SCALE,
      );
    }

    // 更新訂單計數
    if (this.totalOrderCount > 0) {
      this.totalOrderCount -= 1;
    }
    if (orderType === 'b2b' && this.b2bOrderCount > 0) {
      this.b2bOrderCount -= 1;
    } else if (orderType === 'b2c' && this.b2cOrderCount > 0) {
      this.b2cOrderCount -= 1;
    }

    // 重新計算費用
    this.recalculateFee();
  }

  /**
   * 重新計算費用
   * 根據當前的營業額和費率重新計算平台費用
   */
  recalculateFee(): void {
    const feeAmount = this.calculateFeeAmount();
    this.calculatedFee = feeAmount.toFixed(FINANCIAL_PRECISION.SCALE);

    // 檢查是否需要更新豁免狀態
    this.updateExemptionStatus();

    // 更新最後計算日期
    this.lastCalculationDate = new Date();
    this.calculationVersion += 1;

    // 更新狀態
    if (this.status === MonthlyRevenueSummaryStatus.PENDING) {
      this.status = MonthlyRevenueSummaryStatus.CALCULATED;
    } else if (this.status === MonthlyRevenueSummaryStatus.FINALIZED) {
      this.status = MonthlyRevenueSummaryStatus.ADJUSTED;
    }
  }

  /**
   * 更新豁免狀態
   * 根據營業額自動更新豁免狀態
   */
  private updateExemptionStatus(): void {
    const includedRevenueNum = parseFloat(this.includedRevenue);

    if (includedRevenueNum < MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD) {
      this.isExempted = true;
      if (!this.exemptionReason) {
        this.exemptionReason = `月營業額低於 NT$${MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD.toFixed(2)}，免收費`;
      }
    } else {
      // 如果營業額超過閾值，但之前是免收費，需要清除豁免原因
      if (this.isExempted && this.exemptionReason?.includes('月營業額低於')) {
        this.isExempted = false;
        this.exemptionReason = null;
      }
    }
  }

  /**
   * 標記為免收費
   * @param reason 豁免原因
   */
  markAsExempted(reason: string): void {
    if (this.isFinalized()) {
      throw new Error('已定案的月營業額彙總不能修改');
    }

    this.isExempted = true;
    this.exemptionReason = reason;
    this.calculatedFee = '0.00';

    // 更新狀態
    if (this.status === MonthlyRevenueSummaryStatus.PENDING) {
      this.status = MonthlyRevenueSummaryStatus.CALCULATED;
    }
    this.lastCalculationDate = new Date();
    this.calculationVersion += 1;
  }

  /**
   * 標記為已定案
   * 用於鎖定月營業額彙總，防止進一步修改
   */
  markAsFinalized(): void {
    if (this.isFinalized()) {
      throw new Error('月營業額彙總已定案');
    }

    this.status = MonthlyRevenueSummaryStatus.FINALIZED;
    this.lastCalculationDate = new Date();
  }

  /**
   * 獲取總營業額數值
   * @returns 總營業額數值
   */
  getTotalRevenueValue(): number {
    return parseFloat(this.totalRevenue);
  }

  /**
   * 獲取計入月費的營業額數值
   * @returns 計入月費的營業額數值
   */
  getIncludedRevenueValue(): number {
    return parseFloat(this.includedRevenue);
  }

  /**
   * 獲取排除的營業額數值
   * @returns 排除的營業額數值
   */
  getExcludedRevenueValue(): number {
    return parseFloat(this.excludedRevenue);
  }

  /**
   * 獲取費率數值
   * @returns 費率數值
   */
  getFeeRateValue(): number {
    return parseFloat(this.feeRate);
  }

  /**
   * 獲取計算費用數值
   * @returns 計算費用數值
   */
  getCalculatedFeeValue(): number {
    return parseFloat(this.calculatedFee);
  }

  /**
   * 獲取月營業額彙總摘要
   * 用於日誌記錄和顯示
   * @returns 月營業額彙總摘要字符串
   */
  getSummary(): string {
    const monthStr = this.month.toISOString().slice(0, 7);
    return `[${this.userType}] ${monthStr} 月營業額彙總 - 總營業額: ${this.totalRevenue}, 計入月費: ${this.includedRevenue}, 計算費用: ${this.calculatedFee}, 狀態: ${this.status}`;
  }

  /**
   * 創建新的月營業額彙總記錄
   * 工廠方法，用於創建標準化的月營業額彙總記錄
   * @param userId 用戶ID
   * @param userType 用戶類型
   * @param month 月份（YYYY-MM-01格式）
   * @param feeRate 費率（預設 0.0035）
   * @returns 創建的月營業額彙總記錄
   */
  static create(
    userId: string,
    userType: UserRole,
    month: Date,
    feeRate: number = MONTHLY_PLATFORM_FEE.FEE_RATE.DEFAULT,
  ): MonthlyRevenueSummary {
    const summary = new MonthlyRevenueSummary();
    summary.userId = userId;
    summary.userType = userType;
    summary.month = month;
    summary.feeRate = feeRate.toFixed(4);
    summary.totalRevenue = '0.00';
    summary.includedRevenue = '0.00';
    summary.excludedRevenue = '0.00';
    summary.calculatedFee = '0.00';
    summary.isExempted = false;
    summary.status = MonthlyRevenueSummaryStatus.PENDING;
    summary.b2bOrderCount = 0;
    summary.b2cOrderCount = 0;
    summary.totalOrderCount = 0;
    summary.calculationVersion = 1;

    // 初始計算
    summary.recalculateFee();

    return summary;
  }

  /**
   * 從個別營業額明細創建月營業額彙總
   * 用於批量處理個別營業額明細
   * @param userId 用戶ID
   * @param userType 用戶類型
   * @param month 月份（YYYY-MM-01格式）
   * @param revenueDetails 個別營業額明細數組
   * @param feeRate 費率（預設 0.0035）
   * @returns 創建的月營業額彙總記錄
   */
  static createFromRevenueDetails(
    userId: string,
    userType: UserRole,
    month: Date,
    revenueDetails: Array<{
      revenueAmount: number;
      isIncluded: boolean;
      orderType?: 'b2b' | 'b2c';
    }>,
    feeRate: number = MONTHLY_PLATFORM_FEE.FEE_RATE.DEFAULT,
  ): MonthlyRevenueSummary {
    const summary = MonthlyRevenueSummary.create(
      userId,
      userType,
      month,
      feeRate,
    );

    // 添加所有營業額明細
    revenueDetails.forEach((detail) => {
      summary.addRevenue(
        detail.revenueAmount,
        detail.isIncluded,
        detail.orderType,
      );
    });

    return summary;
  }
}
