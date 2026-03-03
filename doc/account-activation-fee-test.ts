/**
 * 帳戶開通費實體測試程式
 * 文檔與測試程式都放置在專案目錄 doc 下
 */

import { UserRole } from '../api-server/src/modules/users/entities/user-role.enum';
import { AccountActivationFee, ActivationFeeStatus, PaymentMethod } from '../api-server/src/modules/finance/entities/account-activation-fee.entity';

// 測試帳戶開通費實體
function testAccountActivationFeeEntity() {
  console.log('=== 帳戶開通費實體測試 ===\n');

  // 測試 1: 創建團購主開通費
  console.log('測試 1: 創建團購主開通費');
  const leaderActivation = AccountActivationFee.create('user-123', UserRole.LEADER);
  console.log(`用戶類型: ${leaderActivation.userType}`);
  console.log(`開通費用: ${leaderActivation.amount}`);
  console.log(`預期費用: ${leaderActivation.getExpectedActivationFee().toFixed(2)}`);
  console.log(`狀態: ${leaderActivation.status}`);
  console.log(`是否團購主: ${leaderActivation.isLeaderActivation()}`);
  console.log(`是否供應商: ${leaderActivation.isSupplierActivation()}`);
  console.log(`是否待付款: ${leaderActivation.isPending()}`);
  console.log(`是否已付款: ${leaderActivation.isPaid()}`);
  console.log(`是否已退款: ${leaderActivation.isRefunded()}`);
  console.log();

  // 測試 2: 創建供應商開通費
  console.log('測試 2: 創建供應商開通費');
  const supplierActivation = AccountActivationFee.create('user-456', UserRole.SUPPLIER);
  console.log(`用戶類型: ${supplierActivation.userType}`);
  console.log(`開通費用: ${supplierActivation.amount}`);
  console.log(`預期費用: ${supplierActivation.getExpectedActivationFee().toFixed(2)}`);
  console.log(`狀態: ${supplierActivation.status}`);
  console.log(`是否團購主: ${supplierActivation.isLeaderActivation()}`);
  console.log(`是否供應商: ${supplierActivation.isSupplierActivation()}`);
  console.log();

  // 測試 3: 標記為已付款（預繳餘額）
  console.log('測試 3: 標記為已付款（預繳餘額）');
  leaderActivation.markAsPaid(PaymentMethod.PREPAID_BALANCE, 'transaction-789');
  console.log(`狀態: ${leaderActivation.status}`);
  console.log(`付款方式: ${leaderActivation.paymentMethod}`);
  console.log(`交易ID: ${leaderActivation.transactionId}`);
  console.log(`付款時間: ${leaderActivation.paidAt}`);
  console.log(`是否使用預繳餘額: ${leaderActivation.isPrepaidBalancePayment()}`);
  console.log(`是否使用銀行轉帳: ${leaderActivation.isBankTransferPayment()}`);
  console.log();

  // 測試 4: 標記為已付款（銀行轉帳）
  console.log('測試 4: 標記為已付款（銀行轉帳）');
  supplierActivation.markAsPaid(PaymentMethod.BANK_TRANSFER);
  console.log(`狀態: ${supplierActivation.status}`);
  console.log(`付款方式: ${supplierActivation.paymentMethod}`);
  console.log(`是否使用預繳餘額: ${supplierActivation.isPrepaidBalancePayment()}`);
  console.log(`是否使用銀行轉帳: ${supplierActivation.isBankTransferPayment()}`);
  console.log();

  // 測試 5: 標記為已退款
  console.log('測試 5: 標記為已退款');
  leaderActivation.markAsRefunded();
  console.log(`狀態: ${leaderActivation.status}`);
  console.log(`退款時間: ${leaderActivation.refundedAt}`);
  console.log(`是否已退款: ${leaderActivation.isRefunded()}`);
  console.log();

  // 測試 6: 獲取摘要
  console.log('測試 6: 獲取摘要');
  console.log(`團購主開通費摘要: ${leaderActivation.getSummary()}`);
  console.log(`供應商開通費摘要: ${supplierActivation.getSummary()}`);
  console.log();

  // 測試 7: 獲取金額數值
  console.log('測試 7: 獲取金額數值');
  console.log(`團購主開通費金額: ${leaderActivation.getAmountValue()}`);
  console.log(`供應商開通費金額: ${supplierActivation.getAmountValue()}`);
  console.log();

  console.log('=== 測試完成 ===');
}

// 執行測試
try {
  testAccountActivationFeeEntity();
} catch (error) {
  console.error('測試錯誤:', error);
}