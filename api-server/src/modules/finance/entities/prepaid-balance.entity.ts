import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import { BalanceStatus } from './balance-status.enum';
import {
  PrepaidTransaction,
  TransactionType,
  ReferenceType,
} from './prepaid-transaction.entity';
import {
  ALLOWED_PREPAID_USER_TYPES,
  ERROR_MESSAGES,
  BALANCE_THRESHOLDS,
  FINANCIAL_PRECISION,
} from '../constants/finance.constants';

/**
 * 預付餘額實體
 * 用於管理用戶的預付餘額，包括當前餘額、可用餘額和安全餘額
 * 支持餘額狀態自動更新和餘額操作驗證
 */
@Entity('prepaid_balances')
export class PrepaidBalance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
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
    name: 'current_balance',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    default: BALANCE_THRESHOLDS.ZERO_BALANCE,
  })
  currentBalance: string;

  @Column({
    name: 'available_balance',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    default: BALANCE_THRESHOLDS.ZERO_BALANCE,
  })
  availableBalance: string;

  @Column({
    name: 'safety_balance',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    default: BALANCE_THRESHOLDS.SAFETY_BALANCE_DEFAULT,
  })
  safetyBalance: string;

  @Column({
    name: 'balance_status',
    type: 'enum',
    enum: BalanceStatus,
    default: BalanceStatus.NORMAL,
  })
  balanceStatus: BalanceStatus;

  @Column({
    name: 'last_topup_at',
    type: 'timestamp',
    nullable: true,
  })
  lastTopupAt: Date;

  @Column({
    name: 'last_deduction_at',
    type: 'timestamp',
    nullable: true,
  })
  lastDeductionAt: Date;

  // 注意：PrepaidTransaction 現在直接與 User 關聯
  // 可以通過 user.transactions 訪問相關交易記錄

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  updateCalculatedFields() {
    this.calculateAvailableBalance();
    this.updateBalanceStatus();
  }

  /**
   * 計算可用餘額
   * 可用餘額 = 當前餘額 - 安全餘額，最小值為0
   */
  calculateAvailableBalance(): void {
    const current = parseFloat(this.currentBalance);
    const safety = parseFloat(this.safetyBalance);
    const available = current - safety;
    this.availableBalance = Math.max(0, available).toFixed(
      FINANCIAL_PRECISION.SCALE,
    );
  }

  /**
   * 更新餘額狀態
   * 根據當前餘額和安全餘額的關係自動更新狀態
   */
  updateBalanceStatus(): void {
    const current = parseFloat(this.currentBalance);
    const safety = parseFloat(this.safetyBalance);

    if (current <= 0) {
      this.balanceStatus = BalanceStatus.INSUFFICIENT;
    } else if (current < safety) {
      this.balanceStatus = BalanceStatus.LOW;
    } else {
      this.balanceStatus = BalanceStatus.NORMAL;
    }
  }

  /**
   * 檢查是否有足夠餘額
   * @param amount 需要檢查的金額
   * @returns 是否有足夠餘額
   */
  hasSufficientBalance(amount: string): boolean {
    const available = parseFloat(this.availableBalance);
    const required = parseFloat(amount);
    return available >= required;
  }

  /**
   * 檢查是否需要充值
   * @returns 是否需要充值
   */
  needsRecharge(): boolean {
    const current = parseFloat(this.currentBalance);
    const safety = parseFloat(this.safetyBalance);
    return current < safety;
  }

  /**
   * 扣除餘額
   * 注意：此方法應在事務中調用以確保併發安全
   * @param amount 扣除金額
   * @throws 當餘額不足或金額無效時拋出錯誤
   */
  deduct(amount: string): void {
    this.validateAmount(amount);

    if (!this.hasSufficientBalance(amount)) {
      throw new Error(
        ERROR_MESSAGES.INSUFFICIENT_BALANCE(this.availableBalance, amount),
      );
    }

    const current = parseFloat(this.currentBalance);
    const deduction = parseFloat(amount);
    this.currentBalance = (current - deduction).toFixed(
      FINANCIAL_PRECISION.SCALE,
    );
    this.lastDeductionAt = new Date();
    this.updateCalculatedFields();
  }

  /**
   * 充值餘額
   * @param amount 充值金額
   * @throws 當金額無效時拋出錯誤
   */
  topup(amount: string): void {
    this.validateAmount(amount);

    const current = parseFloat(this.currentBalance);
    const topup = parseFloat(amount);
    this.currentBalance = (current + topup).toFixed(FINANCIAL_PRECISION.SCALE);
    this.lastTopupAt = new Date();
    this.updateCalculatedFields();
  }

  /**
   * 驗證用戶類型
   * @throws 當用戶類型不允許使用預付餘額時拋出錯誤
   */
  validateUserType(): void {
    if (this.userType === UserRole.CONSUMER) {
      throw new Error(ERROR_MESSAGES.CONSUMER_NO_PREPAID);
    }

    if (!ALLOWED_PREPAID_USER_TYPES.includes(this.userType)) {
      throw new Error(ERROR_MESSAGES.INVALID_USER_TYPE(this.userType));
    }
  }

  /**
   * 驗證金額有效性
   * @param amount 金額字符串
   * @throws 當金額無效時拋出錯誤
   */
  private validateAmount(amount: string): void {
    const amountNum = parseFloat(amount);

    if (isNaN(amountNum)) {
      throw new Error(ERROR_MESSAGES.INVALID_AMOUNT);
    }

    if (amountNum <= 0) {
      throw new Error(ERROR_MESSAGES.INVALID_AMOUNT);
    }
  }

  /**
   * 創建交易記錄
   * 用於在餘額變動時創建對應的交易記錄
   * @param transactionType 交易類型
   * @param amount 交易金額
   * @param balanceBefore 交易前餘額
   * @param balanceAfter 交易後餘額
   * @param transactionDate 交易日期
   * @param referenceId 關聯ID（可選）
   * @param referenceType 關聯類型（可選）
   * @param description 描述（可選）
   * @returns 創建的交易記錄
   */
  createTransaction(
    transactionType: TransactionType,
    amount: string,
    balanceBefore: string,
    balanceAfter: string,
    transactionDate: Date,
    referenceId?: string,
    referenceType?: string,
    description?: string,
  ): PrepaidTransaction {
    const transaction = new PrepaidTransaction();
    transaction.userId = this.userId;
    transaction.transactionType = transactionType;
    transaction.amount = amount;
    transaction.balanceBefore = balanceBefore;
    transaction.balanceAfter = balanceAfter;
    transaction.transactionDate = transactionDate;

    if (referenceId) {
      transaction.referenceId = referenceId;
    }

    if (referenceType) {
      transaction.referenceType = referenceType;
    }

    if (description) {
      transaction.description = description;
    }

    return transaction;
  }
}
