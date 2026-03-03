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
import { PrepaidTransaction } from './prepaid-transaction.entity';
import {
  FINANCIAL_PRECISION,
  ERROR_MESSAGES,
  MONTHLY_PLATFORM_FEE,
} from '../constants/finance.constants';

/**
 * 月平台費狀態枚舉
 * 定義月平台費用的不同狀態
 */
export enum MonthlyPlatformFeeStatus {
  PENDING = 'pending', // 待處理
  PROCESSING = 'processing', // 處理中
  PAID = 'paid', // 已付款
  WAIVED = 'waived', // 已豁免
  FAILED = 'failed', // 付款失敗
  INSUFFICIENT_BALANCE = 'insufficient_balance', // 餘額不足
}

/**
 * 付款方式枚舉
 * 定義月平台費用的付款方式
 */
export enum MonthlyFeePaymentMethod {
  AUTO_DEDUCTION = 'auto_deduction', // 自動扣除
  MANUAL_PAYMENT = 'manual_payment', // 手動付款
}

/**
 * 月平台費用實體
 * 用於記錄用戶的月平台費用，從預繳餘額自動扣除
 * 支持費用豁免和手動付款
 *
 * 唯一約束：每個用戶每個月只能有一筆月平台費記錄
 */
@Entity('monthly_platform_fees')
@Unique(['userId', 'month'])
@Index('idx_monthly_platform_fee_user_id', ['userId'])
@Index('idx_monthly_platform_fee_month', ['month'])
@Index('idx_monthly_platform_fee_status', ['status'])
export class MonthlyPlatformFee {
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
    name: 'revenue_amount',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: false,
  })
  revenueAmount: string;

  @Column({
    name: 'fee_rate',
    type: 'decimal',
    precision: 5,
    scale: 4,
    nullable: false,
  })
  feeRate: string;

  @Column({
    name: 'fee_amount',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: false,
  })
  feeAmount: string;

  @Column({
    type: 'enum',
    enum: MonthlyPlatformFeeStatus,
    default: MonthlyPlatformFeeStatus.PENDING,
  })
  status: MonthlyPlatformFeeStatus;

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: MonthlyFeePaymentMethod,
    nullable: true,
  })
  paymentMethod: MonthlyFeePaymentMethod;

  @Column({
    name: 'transaction_id',
    type: 'uuid',
    nullable: true,
  })
  transactionId: string;

  @ManyToOne(() => PrepaidTransaction, { nullable: true })
  @JoinColumn({ name: 'transaction_id' })
  transaction: PrepaidTransaction;

  @Column({
    name: 'paid_at',
    type: 'timestamp',
    nullable: true,
  })
  paidAt: Date;

  @Column({
    name: 'waived_reason',
    type: 'text',
    nullable: true,
  })
  waivedReason: string;

  @Column({
    name: 'deduction_attempts',
    type: 'int',
    default: 0,
  })
  deductionAttempts: number;

  @Column({
    name: 'last_deduction_attempt',
    type: 'timestamp',
    nullable: true,
  })
  lastDeductionAttempt: Date | null;

  @Column({
    name: 'due_date',
    type: 'date',
    nullable: false,
  })
  dueDate: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  validateMonthlyPlatformFee(): void {
    this.validateUserType();
    this.validateMonth();
    this.validateRevenueAmount();
    this.validateFeeRate();
    this.validateFeeAmount();
    this.validateStatusTransitions();
  }

  /**
   * 驗證用戶類型
   * 只有團購主和供應商需要支付月平台費
   * @throws 當用戶類型無效時拋出錯誤
   */
  private validateUserType(): void {
    if (
      this.userType !== UserRole.LEADER &&
      this.userType !== UserRole.SUPPLIER
    ) {
      throw new Error('只有團購主和供應商需要支付月平台費');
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
   * 驗證營業額
   * 營業額必須為非負數
   * @throws 當營業額無效時拋出錯誤
   */
  private validateRevenueAmount(): void {
    const revenueNum = parseFloat(this.revenueAmount);

    if (isNaN(revenueNum)) {
      throw new Error('營業額必須為有效數字');
    }

    if (revenueNum < 0) {
      throw new Error(ERROR_MESSAGES.INVALID_REVENUE_AMOUNT);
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
   * 驗證費用金額
   * 費用金額必須為非負數，且符合營業額和費率的計算
   * @throws 當費用金額無效時拋出錯誤
   */
  private validateFeeAmount(): void {
    const feeAmountNum = parseFloat(this.feeAmount);

    if (isNaN(feeAmountNum)) {
      throw new Error('費用金額必須為有效數字');
    }

    if (feeAmountNum < 0) {
      throw new Error(ERROR_MESSAGES.INVALID_FEE_AMOUNT);
    }

    // 計算預期的費用金額
    const expectedFeeAmount = this.calculateFeeAmount();
    if (Math.abs(feeAmountNum - expectedFeeAmount) > 0.01) {
      throw new Error(
        `費用金額不一致。預期金額: ${expectedFeeAmount.toFixed(2)}, 實際金額: ${feeAmountNum.toFixed(2)}`,
      );
    }
  }

  /**
   * 驗證狀態轉換
   * 確保狀態轉換符合業務規則
   * @throws 當狀態轉換無效時拋出錯誤
   */
  private validateStatusTransitions(): void {
    // 如果狀態變為已付款，必須設置付款時間
    if (this.status === MonthlyPlatformFeeStatus.PAID && !this.paidAt) {
      throw new Error('已付款狀態必須設置付款時間');
    }

    // 如果狀態變為已豁免，必須設置豁免原因
    if (this.status === MonthlyPlatformFeeStatus.WAIVED && !this.waivedReason) {
      throw new Error(ERROR_MESSAGES.MISSING_WAIVED_REASON);
    }

    // 如果使用自動扣除付款，必須設置付款方式
    if (
      this.paymentMethod === MonthlyFeePaymentMethod.AUTO_DEDUCTION &&
      this.status === MonthlyPlatformFeeStatus.PAID &&
      !this.transactionId
    ) {
      throw new Error('使用自動扣除付款必須設置交易ID');
    }

    // 如果狀態為處理中，必須設置付款方式
    if (
      this.status === MonthlyPlatformFeeStatus.PROCESSING &&
      !this.paymentMethod
    ) {
      throw new Error('處理中狀態必須設置付款方式');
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
    const feeRateNum = parseFloat(this.feeRate);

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
   * 檢查是否免收費
   * 月營業額低於 NT$1,000 免收費
   * @returns 是否免收費
   */
  isExemptedByRevenue(): boolean {
    const revenueNum = parseFloat(this.revenueAmount);
    return revenueNum < MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD;
  }

  /**
   * 檢查是否已付款
   * @returns 是否已付款
   */
  isPaid(): boolean {
    return this.status === MonthlyPlatformFeeStatus.PAID;
  }

  /**
   * 檢查是否已豁免
   * @returns 是否已豁免
   */
  isWaived(): boolean {
    return this.status === MonthlyPlatformFeeStatus.WAIVED;
  }

  /**
   * 檢查是否待處理
   * @returns 是否待處理
   */
  isPending(): boolean {
    return this.status === MonthlyPlatformFeeStatus.PENDING;
  }

  /**
   * 檢查是否處理中
   * @returns 是否處理中
   */
  isProcessing(): boolean {
    return this.status === MonthlyPlatformFeeStatus.PROCESSING;
  }

  /**
   * 檢查是否付款失敗
   * @returns 是否付款失敗
   */
  isFailed(): boolean {
    return this.status === MonthlyPlatformFeeStatus.FAILED;
  }

  /**
   * 檢查是否餘額不足
   * @returns 是否餘額不足
   */
  isInsufficientBalance(): boolean {
    return this.status === MonthlyPlatformFeeStatus.INSUFFICIENT_BALANCE;
  }

  /**
   * 標記為處理中
   * @param paymentMethod 付款方式
   */
  markAsProcessing(paymentMethod: MonthlyFeePaymentMethod): void {
    if (this.isPaid()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_PAID);
    }

    if (this.isWaived()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_WAIVED);
    }

    // 檢查是否已達到最大嘗試次數
    if (this.deductionAttempts >= MONTHLY_PLATFORM_FEE.MAX_DEDUCTION_ATTEMPTS) {
      throw new Error(
        ERROR_MESSAGES.MAX_DEDUCTION_ATTEMPTS_REACHED(
          MONTHLY_PLATFORM_FEE.MAX_DEDUCTION_ATTEMPTS,
        ),
      );
    }

    this.status = MonthlyPlatformFeeStatus.PROCESSING;
    this.paymentMethod = paymentMethod;
    this.lastDeductionAttempt = new Date();
    this.deductionAttempts += 1;
  }

  /**
   * 標記為已付款
   * @param transactionId 交易ID（可選，僅用於自動扣除付款）
   */
  markAsPaid(transactionId?: string): void {
    if (this.isPaid()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_PAID);
    }

    if (this.isWaived()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_WAIVED);
    }

    this.status = MonthlyPlatformFeeStatus.PAID;
    this.paidAt = new Date();

    if (
      this.paymentMethod === MonthlyFeePaymentMethod.AUTO_DEDUCTION &&
      transactionId
    ) {
      this.transactionId = transactionId;
    }
  }

  /**
   * 標記為已豁免
   * @param reason 豁免原因
   */
  markAsWaived(reason: string): void {
    if (this.isPaid()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_CANNOT_BE_WAIVED);
    }

    if (this.isWaived()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_WAIVED);
    }

    this.status = MonthlyPlatformFeeStatus.WAIVED;
    this.waivedReason = reason;
    this.paidAt = new Date();
  }

  /**
   * 標記為付款失敗
   * @param reason 失敗原因（可選）
   */
  markAsFailed(reason?: string): void {
    if (this.isPaid()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_PAID);
    }

    if (this.isWaived()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_WAIVED);
    }

    this.status = MonthlyPlatformFeeStatus.FAILED;
    this.lastDeductionAttempt = new Date();
    this.deductionAttempts += 1;

    if (reason) {
      this.waivedReason = reason;
    }
  }

  /**
   * 標記為餘額不足
   */
  markAsInsufficientBalance(): void {
    if (this.isPaid()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_PAID);
    }

    if (this.isWaived()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_WAIVED);
    }

    this.status = MonthlyPlatformFeeStatus.INSUFFICIENT_BALANCE;
    this.lastDeductionAttempt = new Date();
    this.deductionAttempts += 1;
  }

  /**
   * 重置為待處理狀態
   * 用於重新嘗試付款
   */
  resetToPending(): void {
    if (this.isPaid()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_CANNOT_BE_RESET);
    }

    if (this.isWaived()) {
      throw new Error(ERROR_MESSAGES.MONTHLY_FEE_CANNOT_BE_RESET);
    }

    this.status = MonthlyPlatformFeeStatus.PENDING;
    this.lastDeductionAttempt = null;
  }

  /**
   * 獲取月平台費用摘要
   * 用於日誌記錄和顯示
   * @returns 月平台費用摘要字符串
   */
  getSummary(): string {
    const monthStr = this.month.toISOString().slice(0, 7);
    return `[${this.userType}] ${monthStr} 月平台費 ${this.feeAmount} TWD - 狀態: ${this.status}`;
  }

  /**
   * 獲取費用金額數值
   * @returns 費用金額數值
   */
  getFeeAmountValue(): number {
    return parseFloat(this.feeAmount);
  }

  /**
   * 獲取營業額數值
   * @returns 營業額數值
   */
  getRevenueAmountValue(): number {
    return parseFloat(this.revenueAmount);
  }

  /**
   * 獲取費率數值
   * @returns 費率數值
   */
  getFeeRateValue(): number {
    return parseFloat(this.feeRate);
  }

  /**
   * 檢查是否使用自動扣除付款
   * @returns 是否使用自動扣除付款
   */
  isAutoDeduction(): boolean {
    return this.paymentMethod === MonthlyFeePaymentMethod.AUTO_DEDUCTION;
  }

  /**
   * 檢查是否使用手動付款
   * @returns 是否使用手動付款
   */
  isManualPayment(): boolean {
    return this.paymentMethod === MonthlyFeePaymentMethod.MANUAL_PAYMENT;
  }

  /**
   * 檢查是否已過期
   * @returns 是否已過期
   */
  isOverdue(): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.dueDate < today && !this.isPaid() && !this.isWaived();
  }

  /**
   * 創建新的月平台費記錄
   * 工廠方法，用於創建標準化的月平台費記錄
   * @param userId 用戶ID
   * @param userType 用戶類型
   * @param month 月份（YYYY-MM-01格式）
   * @param revenueAmount 當月營業額
   * @param feeRate 費率（預設 0.0035）
   * @param dueDate 繳費截止日期
   * @returns 創建的月平台費記錄
   */
  static create(
    userId: string,
    userType: UserRole,
    month: Date,
    revenueAmount: number,
    feeRate: number = MONTHLY_PLATFORM_FEE.FEE_RATE.DEFAULT,
    dueDate: Date,
  ): MonthlyPlatformFee {
    const monthlyFee = new MonthlyPlatformFee();
    monthlyFee.userId = userId;
    monthlyFee.userType = userType;
    monthlyFee.month = month;
    monthlyFee.revenueAmount = revenueAmount.toFixed(FINANCIAL_PRECISION.SCALE);
    monthlyFee.feeRate = feeRate.toFixed(4);

    // 計算費用金額
    const feeAmount = monthlyFee.calculateFeeAmount();
    monthlyFee.feeAmount = feeAmount.toFixed(FINANCIAL_PRECISION.SCALE);

    monthlyFee.dueDate = dueDate;
    monthlyFee.status = MonthlyPlatformFeeStatus.PENDING;

    // 如果費用為0，自動標記為已豁免
    if (feeAmount === 0) {
      monthlyFee.status = MonthlyPlatformFeeStatus.WAIVED;
      monthlyFee.waivedReason = `月營業額低於 NT$${MONTHLY_PLATFORM_FEE.EXEMPTION_THRESHOLD.toFixed(2)}，免收費`;
      monthlyFee.paidAt = new Date();
    }

    return monthlyFee;
  }
}
