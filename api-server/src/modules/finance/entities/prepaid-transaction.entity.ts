import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  BeforeInsert,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import {
  FINANCIAL_PRECISION,
  ERROR_MESSAGES,
} from '../constants/finance.constants';

/**
 * 交易類型枚舉
 * 定義預繳交易的不同類型
 */
export enum TransactionType {
  TOPUP = 'topup', // 充值
  DEDUCTION = 'deduction', // 扣除
  REFUND = 'refund', // 退款
}

/**
 * 關聯類型枚舉
 * 定義交易關聯的對象類型
 */
export enum ReferenceType {
  MONTHLY_FEE = 'monthly_fee', // 月費
  ACTIVATION_FEE = 'activation_fee', // 激活費用
  REFUND = 'refund', // 退款
}

/**
 * 預繳交易記錄實體
 * 用於記錄所有預繳餘額的相關交易，提供完整的審計軌跡
 */
@Entity('prepaid_transactions')
@Index('idx_prepaid_transaction_user_id', ['userId'])
@Index('idx_transaction_date', ['transactionDate'])
export class PrepaidTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    name: 'transaction_type',
    type: 'enum',
    enum: TransactionType,
    nullable: false,
  })
  transactionType: TransactionType;

  @Column({
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: false,
  })
  amount: string;

  @Column({
    name: 'balance_before',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: false,
  })
  balanceBefore: string;

  @Column({
    name: 'balance_after',
    type: 'decimal',
    precision: FINANCIAL_PRECISION.PRECISION,
    scale: FINANCIAL_PRECISION.SCALE,
    nullable: false,
  })
  balanceAfter: string;

  @Column({
    name: 'reference_type',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  referenceType: string;

  @Column({
    name: 'reference_id',
    type: 'uuid',
    nullable: true,
  })
  referenceId: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  description: string;

  @Column({
    name: 'transaction_date',
    type: 'date',
    nullable: false,
  })
  transactionDate: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  validateTransaction(): void {
    this.validateAmount();
    this.validateBalance();
    this.validateReference();
    this.validateTransactionDate();
  }

  /**
   * 驗證交易金額
   * @throws 當金額無效時拋出錯誤
   */
  private validateAmount(): void {
    const amountNum = parseFloat(this.amount);

    if (isNaN(amountNum)) {
      throw new Error(ERROR_MESSAGES.INVALID_TRANSACTION_AMOUNT);
    }

    if (amountNum <= 0) {
      throw new Error(ERROR_MESSAGES.INVALID_TRANSACTION_AMOUNT);
    }

    // 根據交易類型驗證金額方向
    switch (this.transactionType) {
      case TransactionType.DEDUCTION:
        // 扣除類型的金額必須為正數
        if (amountNum <= 0) {
          throw new Error(ERROR_MESSAGES.INVALID_TRANSACTION_AMOUNT);
        }
        break;
      case TransactionType.TOPUP:
      case TransactionType.REFUND:
        // 充值和退款類型的金額必須為正數
        if (amountNum <= 0) {
          throw new Error(ERROR_MESSAGES.INVALID_TRANSACTION_AMOUNT);
        }
        break;
    }
  }

  /**
   * 驗證餘額字段
   * @throws 當餘額無效時拋出錯誤
   */
  private validateBalance(): void {
    const balanceBeforeNum = parseFloat(this.balanceBefore);
    const balanceAfterNum = parseFloat(this.balanceAfter);

    if (isNaN(balanceBeforeNum) || isNaN(balanceAfterNum)) {
      throw new Error('餘額字段必須為有效數字');
    }

    if (balanceBeforeNum < 0 || balanceAfterNum < 0) {
      throw new Error('餘額不能為負數');
    }

    // 驗證餘額變化是否符合交易類型
    const expectedBalanceAfter = this.calculateExpectedBalanceAfter();
    if (Math.abs(balanceAfterNum - expectedBalanceAfter) > 0.01) {
      throw new Error(
        `餘額變化不一致。預期餘額後: ${expectedBalanceAfter.toFixed(2)}, 實際餘額後: ${balanceAfterNum.toFixed(2)}`,
      );
    }
  }

  /**
   * 驗證交易日期
   * @throws 當交易日期無效時拋出錯誤
   */
  private validateTransactionDate(): void {
    if (!this.transactionDate) {
      throw new Error('交易日期不能為空');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const transactionDate = new Date(this.transactionDate);
    transactionDate.setHours(0, 0, 0, 0);

    if (transactionDate > today) {
      throw new Error('交易日期不能是未來日期');
    }
  }

  /**
   * 驗證關聯信息
   * 如果提供了 referenceId，則必須提供 referenceType
   */
  private validateReference(): void {
    if (this.referenceId && !this.referenceType) {
      throw new Error(ERROR_MESSAGES.MISSING_REFERENCE_TYPE);
    }

    if (!this.referenceId && this.referenceType) {
      throw new Error(ERROR_MESSAGES.MISSING_REFERENCE_ID);
    }

    // 驗證 referenceType 是否為允許的值
    if (this.referenceType) {
      const allowedReferenceTypes = Object.values(ReferenceType);
      if (
        !allowedReferenceTypes.includes(this.referenceType as ReferenceType)
      ) {
        throw new Error(`無效的關聯類型: ${this.referenceType}`);
      }
    }
  }

  /**
   * 計算預期的交易後餘額
   * @returns 預期的交易後餘額
   */
  private calculateExpectedBalanceAfter(): number {
    const balanceBeforeNum = parseFloat(this.balanceBefore);
    const amountNum = parseFloat(this.amount);

    switch (this.transactionType) {
      case TransactionType.TOPUP:
      case TransactionType.REFUND:
        return balanceBeforeNum + amountNum;
      case TransactionType.DEDUCTION:
        return balanceBeforeNum - amountNum;
      default:
        return balanceBeforeNum;
    }
  }

  /**
   * 檢查交易是否為充值
   * @returns 是否為充值交易
   */
  isTopup(): boolean {
    return this.transactionType === TransactionType.TOPUP;
  }

  /**
   * 檢查交易是否為扣除
   * @returns 是否為扣除交易
   */
  isDeduction(): boolean {
    return this.transactionType === TransactionType.DEDUCTION;
  }

  /**
   * 檢查交易是否為退款
   * @returns 是否為退款交易
   */
  isRefund(): boolean {
    return this.transactionType === TransactionType.REFUND;
  }

  /**
   * 獲取交易摘要
   * 用於日誌記錄和顯示
   * @returns 交易摘要字符串
   */
  getSummary(): string {
    return `[${this.transactionType}] ${this.amount} TWD - 餘額: ${this.balanceBefore} → ${this.balanceAfter}`;
  }

  /**
   * 獲取交易方向
   * @returns 交易方向：'in' 表示增加餘額，'out' 表示減少餘額
   */
  getDirection(): 'in' | 'out' {
    switch (this.transactionType) {
      case TransactionType.TOPUP:
      case TransactionType.REFUND:
        return 'in';
      case TransactionType.DEDUCTION:
        return 'out';
      default:
        return 'out';
    }
  }

  /**
   * 獲交易金額的數值
   * @returns 交易金額數值
   */
  getAmountValue(): number {
    return parseFloat(this.amount);
  }
}
