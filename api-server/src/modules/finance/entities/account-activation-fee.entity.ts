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
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import { PrepaidTransaction } from './prepaid-transaction.entity';
import {
  FINANCIAL_PRECISION,
  ERROR_MESSAGES,
  ACTIVATION_FEES,
} from '../constants/finance.constants';

/**
 * 帳戶開通費狀態枚舉
 * 定義開通費用的不同狀態
 */
export enum ActivationFeeStatus {
  PENDING = 'pending', // 待付款
  PAID = 'paid', // 已付款
  REFUNDED = 'refunded', // 已退款
}

/**
 * 付款方式枚舉
 * 定義開通費用的付款方式
 */
export enum PaymentMethod {
  PREPAID_BALANCE = 'prepaid_balance', // 預繳餘額
  BANK_TRANSFER = 'bank_transfer', // 銀行轉帳
}

/**
 * 帳戶開通費實體
 * 用於記錄用戶的帳戶開通費用，包括團購主和供應商
 * 支持從預繳餘額扣除和銀行轉帳兩種付款方式
 */
@Entity('account_activation_fees')
@Index('idx_account_activation_fee_user_id', ['userId'])
@Index('idx_account_activation_fee_status', ['status'])
@Index('idx_account_activation_fee_user_type', ['userType'])
export class AccountActivationFee {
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
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: false,
  })
  amount: string;

  @Column({
    type: 'enum',
    enum: ActivationFeeStatus,
    default: ActivationFeeStatus.PENDING,
  })
  status: ActivationFeeStatus;

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: PaymentMethod,
    nullable: true,
  })
  paymentMethod: PaymentMethod;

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
    name: 'refunded_at',
    type: 'timestamp',
    nullable: true,
  })
  refundedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  validateActivationFee(): void {
    this.validateUserType();
    this.validateAmount();
    this.validateStatusTransitions();
  }

  /**
   * 驗證用戶類型
   * 只有團購主和供應商需要支付開通費
   * @throws 當用戶類型無效時拋出錯誤
   */
  private validateUserType(): void {
    if (
      this.userType !== UserRole.LEADER &&
      this.userType !== UserRole.SUPPLIER
    ) {
      throw new Error('只有團購主和供應商需要支付帳戶開通費');
    }
  }

  /**
   * 驗證金額
   * 根據用戶類型驗證開通費用金額
   * @throws 當金額無效時拋出錯誤
   */
  private validateAmount(): void {
    const amountNum = parseFloat(this.amount);

    if (isNaN(amountNum)) {
      throw new Error(ERROR_MESSAGES.INVALID_AMOUNT);
    }

    if (amountNum <= 0) {
      throw new Error(ERROR_MESSAGES.INVALID_AMOUNT);
    }

    // 根據用戶類型驗證開通費用金額
    const expectedAmount = this.getExpectedActivationFee();
    if (Math.abs(amountNum - expectedAmount) > 0.01) {
      throw new Error(
        ERROR_MESSAGES.INVALID_ACTIVATION_FEE_AMOUNT(
          this.userType,
          expectedAmount,
          amountNum,
        ),
      );
    }
  }

  /**
   * 驗證狀態轉換
   * 確保狀態轉換符合業務規則
   * @throws 當狀態轉換無效時拋出錯誤
   */
  private validateStatusTransitions(): void {
    // 如果狀態變為已付款，必須設置付款時間和付款方式
    if (this.status === ActivationFeeStatus.PAID && !this.paidAt) {
      throw new Error('已付款狀態必須設置付款時間');
    }

    if (this.status === ActivationFeeStatus.PAID && !this.paymentMethod) {
      throw new Error('已付款狀態必須設置付款方式');
    }

    // 如果狀態變為已退款，必須設置退款時間
    if (this.status === ActivationFeeStatus.REFUNDED && !this.refundedAt) {
      throw new Error('已退款狀態必須設置退款時間');
    }

    // 如果使用預繳餘額付款，必須設置交易ID
    if (
      this.paymentMethod === PaymentMethod.PREPAID_BALANCE &&
      this.status === ActivationFeeStatus.PAID &&
      !this.transactionId
    ) {
      throw new Error('使用預繳餘額付款必須設置交易ID');
    }
  }

  /**
   * 獲取預期的開通費用金額
   * 根據用戶類型返回對應的開通費用
   * @returns 預期的開通費用金額
   */
  getExpectedActivationFee(): number {
    switch (this.userType) {
      case UserRole.LEADER:
        return parseFloat(ACTIVATION_FEES.LEADER); // 團購主開通費：NT$10,000
      case UserRole.SUPPLIER:
        return parseFloat(ACTIVATION_FEES.SUPPLIER); // 供應商開通費：NT$30,000
      default:
        return 0.0;
    }
  }

  /**
   * 檢查是否為團購主開通費
   * @returns 是否為團購主開通費
   */
  isLeaderActivation(): boolean {
    return this.userType === UserRole.LEADER;
  }

  /**
   * 檢查是否為供應商開通費
   * @returns 是否為供應商開通費
   */
  isSupplierActivation(): boolean {
    return this.userType === UserRole.SUPPLIER;
  }

  /**
   * 檢查是否已付款
   * @returns 是否已付款
   */
  isPaid(): boolean {
    return this.status === ActivationFeeStatus.PAID;
  }

  /**
   * 檢查是否已退款
   * @returns 是否已退款
   */
  isRefunded(): boolean {
    return this.status === ActivationFeeStatus.REFUNDED;
  }

  /**
   * 檢查是否待付款
   * @returns 是否待付款
   */
  isPending(): boolean {
    return this.status === ActivationFeeStatus.PENDING;
  }

  /**
   * 標記為已付款
   * @param paymentMethod 付款方式
   * @param transactionId 交易ID（可選，僅用於預繳餘額付款）
   */
  markAsPaid(paymentMethod: PaymentMethod, transactionId?: string): void {
    if (this.isPaid()) {
      throw new Error(ERROR_MESSAGES.ACTIVATION_FEE_ALREADY_PAID);
    }

    if (this.isRefunded()) {
      throw new Error(ERROR_MESSAGES.ACTIVATION_FEE_ALREADY_REFUNDED);
    }

    this.status = ActivationFeeStatus.PAID;
    this.paymentMethod = paymentMethod;
    this.paidAt = new Date();

    if (paymentMethod === PaymentMethod.PREPAID_BALANCE) {
      if (!transactionId) {
        throw new Error('使用預繳餘額付款必須提供交易ID');
      }
      this.transactionId = transactionId;
    }
  }

  /**
   * 標記為已退款
   */
  markAsRefunded(): void {
    if (!this.isPaid()) {
      throw new Error(ERROR_MESSAGES.ACTIVATION_FEE_NOT_PAID);
    }

    if (this.isRefunded()) {
      throw new Error('開通費用已退款，無法重複退款');
    }

    this.status = ActivationFeeStatus.REFUNDED;
    this.refundedAt = new Date();
  }

  /**
   * 獲取開通費用摘要
   * 用於日誌記錄和顯示
   * @returns 開通費用摘要字符串
   */
  getSummary(): string {
    return `[${this.userType}] 帳戶開通費 ${this.amount} TWD - 狀態: ${this.status}`;
  }

  /**
   * 獲取開通費用金額數值
   * @returns 開通費用金額數值
   */
  getAmountValue(): number {
    return parseFloat(this.amount);
  }

  /**
   * 檢查是否使用預繳餘額付款
   * @returns 是否使用預繳餘額付款
   */
  isPrepaidBalancePayment(): boolean {
    return this.paymentMethod === PaymentMethod.PREPAID_BALANCE;
  }

  /**
   * 檢查是否使用銀行轉帳付款
   * @returns 是否使用銀行轉帳付款
   */
  isBankTransferPayment(): boolean {
    return this.paymentMethod === PaymentMethod.BANK_TRANSFER;
  }

  /**
   * 創建新的帳戶開通費記錄
   * 工廠方法，用於創建標準化的開通費記錄
   * @param userId 用戶ID
   * @param userType 用戶類型
   * @returns 創建的帳戶開通費記錄
   */
  static create(userId: string, userType: UserRole): AccountActivationFee {
    const activationFee = new AccountActivationFee();
    activationFee.userId = userId;
    activationFee.userType = userType;
    activationFee.amount = activationFee
      .getExpectedActivationFee()
      .toFixed(FINANCIAL_PRECISION.SCALE);
    activationFee.status = ActivationFeeStatus.PENDING;
    return activationFee;
  }
}
