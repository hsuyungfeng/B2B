# 財務與收費系統（預繳餘額）實施計劃 - 第一部分

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 建立完整的預繳餘額財務系統，包括開通費用、月結平台費用、自動扣費、餘額監控等功能

**Architecture:** 基於 NestJS + TypeORM + PostgreSQL，建立財務模組，包含預繳餘額管理、費用計算、自動扣費排程、餘額監控等服務

**Tech Stack:** NestJS, TypeORM, PostgreSQL, Redis (排程), Bull (任務隊列), Jest (測試)

---

## 階段1：數據庫結構建立

### Task 1: 創建預繳餘額相關實體

**Files:**
- Create: `api-server/src/modules/finance/entities/prepaid-balance.entity.ts`
- Create: `api-server/src/modules/finance/entities/prepaid-transaction.entity.ts`
- Create: `api-server/src/modules/finance/entities/account-activation-fee.entity.ts`
- Create: `api-server/src/modules/finance/entities/monthly-platform-fee.entity.ts`
- Create: `api-server/src/modules/finance/entities/individual-revenue-detail.entity.ts`
- Create: `api-server/src/modules/finance/entities/monthly-revenue-summary.entity.ts`

**Step 1: 創建預繳餘額實體**

```typescript
// api-server/src/modules/finance/entities/prepaid-balance.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { User } from '../../../users/entities/user.entity';

@Entity('prepaid_balances')
export class PrepaidBalance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @Column({ name: 'user_type', type: 'varchar', length: 20 })
  userType: string; // 'supplier' | 'leader' | 'consumer'

  @Column({ name: 'current_balance', type: 'decimal', precision: 12, scale: 2, default: 0 })
  currentBalance: number;

  @Column({ name: 'available_balance', type: 'decimal', precision: 12, scale: 2, default: 0 })
  availableBalance: number;

  @Column({ name: 'safety_balance', type: 'decimal', precision: 12, scale: 2, default: 1000 })
  safetyBalance: number;

  @Column({ name: 'last_topup_at', type: 'timestamptz', nullable: true })
  lastTopupAt: Date;

  @Column({ name: 'last_deduction_at', type: 'timestamptz', nullable: true })
  lastDeductionAt: Date;

  @Column({ name: 'balance_status', type: 'varchar', length: 20, default: 'normal' })
  balanceStatus: string; // 'normal' | 'low' | 'insufficient'

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
```

**Step 2: 創建預繳交易記錄實體**

```typescript
// api-server/src/modules/finance/entities/prepaid-transaction.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../../users/entities/user.entity';

@Entity('prepaid_transactions')
export class PrepaidTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'transaction_type', type: 'varchar', length: 20 })
  transactionType: string; // 'topup' | 'deduction' | 'refund'

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ name: 'balance_before', type: 'decimal', precision: 12, scale: 2 })
  balanceBefore: number;

  @Column({ name: 'balance_after', type: 'decimal', precision: 12, scale: 2 })
  balanceAfter: number;

  @Column({ name: 'reference_type', type: 'varchar', length: 50, nullable: true })
  referenceType: string; // 'monthly_fee' | 'activation_fee' | 'refund'

  @Column({ name: 'reference_id', type: 'uuid', nullable: true })
  referenceId: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ name: 'transaction_date', type: 'date' })
  transactionDate: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Step 3: 創建開通費用實體**

```typescript
// api-server/src/modules/finance/entities/account-activation-fee.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../../users/entities/user.entity';

@Entity('account_activation_fees')
export class AccountActivationFee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'user_type', type: 'varchar', length: 20 })
  userType: string;

  @Column({ name: 'fee_amount', type: 'decimal', precision: 12, scale: 2 })
  feeAmount: number;

  @Column({ name: 'payment_method', type: 'varchar', length: 20, default: 'prepaid' })
  paymentMethod: string; // 'prepaid' | 'bank_transfer'

  @Column({ name: 'payment_status', type: 'varchar', length: 20, default: 'pending' })
  paymentStatus: string; // 'pending' | 'paid' | 'failed'

  @Column({ name: 'paid_from_balance', type: 'boolean', default: false })
  paidFromBalance: boolean;

  @Column({ name: 'balance_deduction_id', type: 'uuid', nullable: true })
  balanceDeductionId: string;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date;

  @Column({ name: 'transaction_id', type: 'varchar', length: 100, nullable: true })
  transactionId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Step 4: 創建月結平台費用實體**

```typescript
// api-server/src/modules/finance/entities/monthly-platform-fee.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../../users/entities/user.entity';

@Entity('monthly_platform_fees')
export class MonthlyPlatformFee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'user_type', type: 'varchar', length: 20 })
  userType: string;

  @Column({ name: 'period', type: 'varchar', length: 7 })
  period: string; // YYYY-MM

  @Column({ name: 'monthly_revenue', type: 'decimal', precision: 12, scale: 2, default: 0 })
  monthlyRevenue: number;

  @Column({ name: 'fee_rate', type: 'decimal', precision: 5, scale: 4, default: 0.0035 })
  feeRate: number; // 0.35%

  @Column({ name: 'calculated_fee', type: 'decimal', precision: 12, scale: 2 })
  calculatedFee: number;

  @Column({ type: 'boolean', default: false })
  exempted: boolean;

  @Column({ name: 'final_fee', type: 'decimal', precision: 12, scale: 2 })
  finalFee: number;

  @Column({ name: 'payment_method', type: 'varchar', length: 20, default: 'auto_deduction' })
  paymentMethod: string; // 'auto_deduction' | 'manual_payment'

  @Column({ name: 'payment_status', type: 'varchar', length: 20, default: 'pending' })
  paymentStatus: string; // 'pending' | 'processing' | 'paid' | 'failed' | 'insufficient_balance'

  @Column({ name: 'deducted_from_balance', type: 'boolean', default: false })
  deductedFromBalance: boolean;

  @Column({ name: 'balance_deduction_id', type: 'uuid', nullable: true })
  balanceDeductionId: string;

  @Column({ name: 'deduction_attempts', type: 'int', default: 0 })
  deductionAttempts: number;

  @Column({ name: 'last_deduction_attempt', type: 'timestamptz', nullable: true })
  lastDeductionAttempt: Date;

  @Column({ name: 'due_date', type: 'date' })
  dueDate: Date;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date;

  @Column({ name: 'transaction_id', type: 'varchar', length: 100, nullable: true })
  transactionId: string;

  @Column({ name: 'low_balance_notified', type: 'boolean', default: false })
  lowBalanceNotified: boolean;

  @Column({ name: 'invoice_sent_at', type: 'timestamptz', nullable: true })
  invoiceSentAt: Date;

  @Column({ name: 'invoice_confirmed_at', type: 'timestamptz', nullable: true })
  invoiceConfirmedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Step 5: 創建個別營業額詳細記錄實體**

```typescript
// api-server/src/modules/finance/entities/individual-revenue-detail.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { User } from '../../../users/entities/user.entity';

@Entity('individual_revenue_details')
@Index('idx_user_period', ['userId', 'period'])
export class IndividualRevenueDetail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'user_type', type: 'varchar', length: 20 })
  userType: string;

  @Column({ name: 'period', type: 'varchar', length: 7 })
  period: string; // YYYY-MM

  @Column({ name: 'order_type', type: 'varchar', length: 10 })
  orderType: string; // 'b2b' | 'b2c'

  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @Column({ name: 'order_amount', type: 'decimal', precision: 12, scale: 2 })
  orderAmount: number;

  @Column({ name: 'order_quantity', type: 'int' })
  orderQuantity: number;

  @Column({ name: 'revenue_share_rate', type: 'decimal', precision: 5, scale: 4, default: 1.0 })
  revenueShareRate: number;

  @Column({ name: 'calculated_revenue', type: 'decimal', precision: 12, scale: 2 })
  calculatedRevenue: number;

  @Column({ name: 'is_refunded', type: 'boolean', default: false })
  isRefunded: boolean;

  @Column({ name: 'refund_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  refundAmount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Step 6: 創建月營業額彙總實體**

```typescript
// api-server/src/modules/finance/entities/monthly-revenue-summary.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../../users/entities/user.entity';

@Entity('monthly_revenue_summary')
export class MonthlyRevenueSummary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'user_type', type: 'varchar', length: 20 })
  userType: string;

  @Column({ name: 'period', type: 'varchar', length: 7 })
  period: string; // YYYY-MM

  @Column({ name: 'total_gross_revenue', type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalGrossRevenue: number;

  @Column({ name: 'total_refunds', type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalRefunds: number;

  @Column({ name: 'net_revenue', type: 'decimal', precision: 12, scale: 2, default: 0 })
  netRevenue: number;

  @Column({ name: 'exempt_threshold', type: 'decimal', precision: 12, scale: 2, default: 1000 })
  exemptThreshold: number;

  @Column({ name: 'taxable_revenue', type: 'decimal', precision: 12, scale: 2, default: 0 })
  taxableRevenue: number;

  @Column({ name: 'b2b_order_count', type: 'int', default: 0 })
  b2bOrderCount: number;

  @Column({ name: 'b2c_order_count', type: 'int', default: 0 })
  b2cOrderCount: number;

  @Column({ name: 'total_order_count', type: 'int', default: 0 })
  totalOrderCount: number;

  @Column({ name: 'calculated_at', type: 'timestamptz', nullable: true })
  calculatedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Step 7: 運行遷移測試**

```bash
cd /home/amd/DevSoft/B2BC/api-server
npm run typeorm migration:generate -- src/migrations/AddFinanceEntities
npm run typeorm migration:run
```

**Step 8: 提交數據庫結構**

```bash
git add api-server/src/modules/finance/entities/*.ts
git add api-server/src/migrations/*
git commit -m "feat: 建立財務系統數據庫實體"
```

---

**Plan complete and saved to `docs/plans/2026-03-01-financial-system-implementation-part1.md`. Two execution options:**

**1. Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration

**2. Parallel Session (separate)** - Open new session with executing-plans, batch execution with checkpoints

**Which approach?**