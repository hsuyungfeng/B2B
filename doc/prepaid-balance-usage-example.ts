/**
 * 預付餘額實體使用示例
 * 展示如何正確使用修復後的 PrepaidBalance 實體
 */

// 注意：這是 TypeScript 示例，實際使用時需要適當的導入

/**
 * 示例 1: 創建新的預付餘額記錄
 */
async function createPrepaidBalanceExample() {
  // 假設這是從數據庫加載或創建的實體
  const prepaidBalance = new PrepaidBalance();
  
  // 設置基本屬性
  prepaidBalance.userId = 'user-123';
  prepaidBalance.userType = UserRole.LEADER; // 或 UserRole.SUPPLIER
  
  // 設置初始餘額（使用字符串）
  prepaidBalance.currentBalance = '5000.00';
  prepaidBalance.safetyBalance = '1000.00';
  
  // 自動計算可用餘額和狀態
  prepaidBalance.updateCalculatedFields();
  
  console.log('創建預付餘額:');
  console.log(`當前餘額: ${prepaidBalance.currentBalance}`);
  console.log(`安全餘額: ${prepaidBalance.safetyBalance}`);
  console.log(`可用餘額: ${prepaidBalance.availableBalance}`);
  console.log(`餘額狀態: ${prepaidBalance.balanceStatus}`);
}

/**
 * 示例 2: 扣除餘額（應在事務中進行）
 */
async function deductBalanceExample() {
  const prepaidBalance = new PrepaidBalance();
  prepaidBalance.currentBalance = '3000.00';
  prepaidBalance.safetyBalance = '1000.00';
  prepaidBalance.updateCalculatedFields();
  
  console.log('\n扣除餘額前:');
  console.log(`當前餘額: ${prepaidBalance.currentBalance}`);
  console.log(`可用餘額: ${prepaidBalance.availableBalance}`);
  
  try {
    // 扣除金額（使用字符串）
    prepaidBalance.deduct('500.00');
    
    console.log('\n扣除 500.00 後:');
    console.log(`當前餘額: ${prepaidBalance.currentBalance}`);
    console.log(`可用餘額: ${prepaidBalance.availableBalance}`);
    console.log(`餘額狀態: ${prepaidBalance.balanceStatus}`);
  } catch (error) {
    console.error(`扣除失敗: ${error.message}`);
  }
}

/**
 * 示例 3: 充值餘額
 */
async function topupBalanceExample() {
  const prepaidBalance = new PrepaidBalance();
  prepaidBalance.currentBalance = '800.00';
  prepaidBalance.safetyBalance = '1000.00';
  prepaidBalance.updateCalculatedFields();
  
  console.log('\n充值前:');
  console.log(`當前餘額: ${prepaidBalance.currentBalance}`);
  console.log(`可用餘額: ${prepaidBalance.availableBalance}`);
  console.log(`餘額狀態: ${prepaidBalance.balanceStatus}`);
  
  try {
    // 充值金額（使用字符串）
    prepaidBalance.topup('500.00');
    
    console.log('\n充值 500.00 後:');
    console.log(`當前餘額: ${prepaidBalance.currentBalance}`);
    console.log(`可用餘額: ${prepaidBalance.availableBalance}`);
    console.log(`餘額狀態: ${prepaidBalance.balanceStatus}`);
  } catch (error) {
    console.error(`充值失敗: ${error.message}`);
  }
}

/**
 * 示例 4: 驗證用戶類型
 */
async function validateUserTypeExample() {
  const prepaidBalance = new PrepaidBalance();
  
  // 測試有效的用戶類型
  prepaidBalance.userType = UserRole.LEADER;
  try {
    prepaidBalance.validateUserType();
    console.log('\n用戶類型驗證通過: LEADER');
  } catch (error) {
    console.error(`用戶類型驗證失敗: ${error.message}`);
  }
  
  // 測試無效的用戶類型
  prepaidBalance.userType = UserRole.CONSUMER;
  try {
    prepaidBalance.validateUserType();
    console.log('用戶類型驗證通過: CONSUMER');
  } catch (error) {
    console.error(`用戶類型驗證失敗: ${error.message}`);
  }
}

/**
 * 示例 5: 輸入驗證
 */
async function inputValidationExample() {
  const prepaidBalance = new PrepaidBalance();
  prepaidBalance.currentBalance = '1000.00';
  prepaidBalance.safetyBalance = '500.00';
  prepaidBalance.updateCalculatedFields();
  
  console.log('\n輸入驗證測試:');
  
  // 測試有效金額
  try {
    prepaidBalance.deduct('100.00');
    console.log('扣除 100.00: 成功');
  } catch (error) {
    console.error(`扣除 100.00: ${error.message}`);
  }
  
  // 測試無效金額（負數）
  try {
    prepaidBalance.deduct('-50.00');
    console.log('扣除 -50.00: 成功');
  } catch (error) {
    console.error(`扣除 -50.00: ${error.message}`);
  }
  
  // 測試無效金額（非數字）
  try {
    prepaidBalance.deduct('invalid');
    console.log('扣除 "invalid": 成功');
  } catch (error) {
    console.error(`扣除 "invalid": ${error.message}`);
  }
  
  // 測試零金額
  try {
    prepaidBalance.deduct('0.00');
    console.log('扣除 0.00: 成功');
  } catch (error) {
    console.error(`扣除 0.00: ${error.message}`);
  }
}

/**
 * 示例 6: 在事務中使用（概念示例）
 */
async function useInTransactionExample() {
  console.log('\n事務使用示例:');
  console.log('在實際應用中，應使用 TypeORM 的事務管理器:');
  console.log(`
    import { EntityManager } from 'typeorm';
    
    async function processPayment(userId: string, amount: string) {
      return await entityManager.transaction(async (transactionalEntityManager) => {
        // 1. 加載預付餘額（使用悲觀鎖定）
        const balance = await transactionalEntityManager.findOne(PrepaidBalance, {
          where: { userId },
          lock: { mode: 'pessimistic_write' }
        });
        
        if (!balance) {
          throw new Error('預付餘額記錄不存在');
        }
        
        // 2. 扣除餘額（在事務中安全執行）
        balance.deduct(amount);
        
        // 3. 保存更改
        await transactionalEntityManager.save(balance);
        
        // 4. 創建支付記錄等...
        
        return balance;
      });
    }
  `);
}

/**
 * 運行所有示例
 */
async function runAllExamples() {
  console.log('=== 預付餘額實體使用示例 ===\n');
  
  await createPrepaidBalanceExample();
  await deductBalanceExample();
  await topupBalanceExample();
  await validateUserTypeExample();
  await inputValidationExample();
  await useInTransactionExample();
  
  console.log('\n=== 示例結束 ===');
}

// 註：實際運行需要適當的導入和環境
console.log(`
注意：這是一個 TypeScript 示例文件，需要以下導入：

import { PrepaidBalance } from './modules/finance/entities/prepaid-balance.entity';
import { UserRole } from './modules/users/entities/user-role.enum';

要運行此示例，請：
1. 將文件複製到適當的目錄
2. 添加必要的導入
3. 使用 TypeScript 編譯並運行
`);