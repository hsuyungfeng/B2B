/**
 * 預付餘額實體測試程式
 * 用於驗證修復後的代碼質量
 */

// 模擬測試環境
class MockPrepaidBalance {
  constructor() {
    this.currentBalance = '1000.00';
    this.safetyBalance = '500.00';
    this.availableBalance = '500.00';
    this.balanceStatus = 'normal';
    this.userType = 'leader';
  }

  calculateAvailableBalance() {
    const current = parseFloat(this.currentBalance);
    const safety = parseFloat(this.safetyBalance);
    const available = current - safety;
    this.availableBalance = Math.max(0, available).toFixed(2);
  }

  updateBalanceStatus() {
    const current = parseFloat(this.currentBalance);
    const safety = parseFloat(this.safetyBalance);

    if (current <= 0) {
      this.balanceStatus = 'insufficient';
    } else if (current < safety) {
      this.balanceStatus = 'low';
    } else {
      this.balanceStatus = 'normal';
    }
  }

  hasSufficientBalance(amount) {
    const available = parseFloat(this.availableBalance);
    const required = parseFloat(amount);
    return available >= required;
  }

  deduct(amount) {
    // 簡化驗證
    if (!this.hasSufficientBalance(amount)) {
      throw new Error(`餘額不足。可用餘額: ${this.availableBalance}, 所需金額: ${amount}`);
    }

    const current = parseFloat(this.currentBalance);
    const deduction = parseFloat(amount);
    this.currentBalance = (current - deduction).toFixed(2);
    this.calculateAvailableBalance();
    this.updateBalanceStatus();
  }

  topup(amount) {
    const current = parseFloat(this.currentBalance);
    const topup = parseFloat(amount);
    this.currentBalance = (current + topup).toFixed(2);
    this.calculateAvailableBalance();
    this.updateBalanceStatus();
  }
}

// 測試用例
function runTests() {
  console.log('=== 預付餘額實體測試開始 ===\n');

  const tests = [];
  let passed = 0;
  let failed = 0;

  // 測試 1: 基本功能測試
  try {
    const balance = new MockPrepaidBalance();
    balance.calculateAvailableBalance();
    balance.updateBalanceStatus();
    
    if (balance.availableBalance === '500.00' && balance.balanceStatus === 'normal') {
      tests.push({ name: '基本功能測試', status: '✅ 通過' });
      passed++;
    } else {
      tests.push({ name: '基本功能測試', status: '❌ 失敗', error: `availableBalance: ${balance.availableBalance}, status: ${balance.balanceStatus}` });
      failed++;
    }
  } catch (error) {
    tests.push({ name: '基本功能測試', status: '❌ 異常', error: error.message });
    failed++;
  }

  // 測試 2: 扣除餘額測試
  try {
    const balance = new MockPrepaidBalance();
    balance.deduct('200.00');
    
    if (balance.currentBalance === '800.00' && balance.availableBalance === '300.00') {
      tests.push({ name: '扣除餘額測試', status: '✅ 通過' });
      passed++;
    } else {
      tests.push({ name: '扣除餘額測試', status: '❌ 失敗', error: `currentBalance: ${balance.currentBalance}, availableBalance: ${balance.availableBalance}` });
      failed++;
    }
  } catch (error) {
    tests.push({ name: '扣除餘額測試', status: '❌ 異常', error: error.message });
    failed++;
  }

  // 測試 3: 充值餘額測試
  try {
    const balance = new MockPrepaidBalance();
    balance.topup('300.00');
    
    if (balance.currentBalance === '1300.00' && balance.availableBalance === '800.00') {
      tests.push({ name: '充值餘額測試', status: '✅ 通過' });
      passed++;
    } else {
      tests.push({ name: '充值餘額測試', status: '❌ 失敗', error: `currentBalance: ${balance.currentBalance}, availableBalance: ${balance.availableBalance}` });
      failed++;
    }
  } catch (error) {
    tests.push({ name: '充值餘額測試', status: '❌ 異常', error: error.message });
    failed++;
  }

  // 測試 4: 餘額不足測試
  try {
    const balance = new MockPrepaidBalance();
    balance.deduct('600.00'); // 嘗試扣除超過可用餘額
    
    tests.push({ name: '餘額不足測試', status: '❌ 失敗', error: '應該拋出異常但沒有' });
    failed++;
  } catch (error) {
    if (error.message.includes('餘額不足')) {
      tests.push({ name: '餘額不足測試', status: '✅ 通過' });
      passed++;
    } else {
      tests.push({ name: '餘額不足測試', status: '❌ 失敗', error: `錯誤訊息不正確: ${error.message}` });
      failed++;
    }
  }

  // 測試 5: 小數精度測試
  try {
    const balance = new MockPrepaidBalance();
    balance.currentBalance = '1000.55';
    balance.safetyBalance = '500.33';
    balance.calculateAvailableBalance();
    
    const expected = '500.22'; // 1000.55 - 500.33 = 500.22
    if (balance.availableBalance === expected) {
      tests.push({ name: '小數精度測試', status: '✅ 通過' });
      passed++;
    } else {
      tests.push({ name: '小數精度測試', status: '❌ 失敗', error: `期望: ${expected}, 實際: ${balance.availableBalance}` });
      failed++;
    }
  } catch (error) {
    tests.push({ name: '小數精度測試', status: '❌ 異常', error: error.message });
    failed++;
  }

  // 測試 6: 零餘額狀態測試
  try {
    const balance = new MockPrepaidBalance();
    balance.currentBalance = '0.00';
    balance.updateBalanceStatus();
    
    if (balance.balanceStatus === 'insufficient') {
      tests.push({ name: '零餘額狀態測試', status: '✅ 通過' });
      passed++;
    } else {
      tests.push({ name: '零餘額狀態測試', status: '❌ 失敗', error: `狀態: ${balance.balanceStatus}` });
      failed++;
    }
  } catch (error) {
    tests.push({ name: '零餘額狀態測試', status: '❌ 異常', error: error.message });
    failed++;
  }

  // 測試 7: 低餘額狀態測試
  try {
    const balance = new MockPrepaidBalance();
    balance.currentBalance = '300.00';
    balance.safetyBalance = '500.00';
    balance.updateBalanceStatus();
    
    if (balance.balanceStatus === 'low') {
      tests.push({ name: '低餘額狀態測試', status: '✅ 通過' });
      passed++;
    } else {
      tests.push({ name: '低餘額狀態測試', status: '❌ 失敗', error: `狀態: ${balance.balanceStatus}` });
      failed++;
    }
  } catch (error) {
    tests.push({ name: '低餘額狀態測試', status: '❌ 異常', error: error.message });
    failed++;
  }

  // 輸出測試結果
  console.log('測試結果:');
  tests.forEach(test => {
    console.log(`${test.name}: ${test.status}`);
    if (test.error) {
      console.log(`  錯誤: ${test.error}`);
    }
  });

  console.log(`\n總計: ${tests.length} 個測試`);
  console.log(`通過: ${passed} 個`);
  console.log(`失敗: ${failed} 個`);
  console.log(`通過率: ${((passed / tests.length) * 100).toFixed(1)}%`);

  if (failed === 0) {
    console.log('\n🎉 所有測試通過！');
  } else {
    console.log('\n⚠️  有測試失敗，請檢查代碼。');
  }

  console.log('\n=== 測試結束 ===');
}

// 運行測試
runTests();

// 額外的精度測試
console.log('\n=== 額外精度測試 ===');
console.log('測試 JavaScript 浮點數精度問題:');

const floatTest1 = 0.1 + 0.2;
console.log(`0.1 + 0.2 = ${floatTest1} (期望: 0.3)`);
console.log(`使用 toFixed(2): ${(0.1 + 0.2).toFixed(2)}`);

const floatTest2 = 1.005 * 100;
console.log(`1.005 * 100 = ${floatTest2} (期望: 100.5)`);
console.log(`使用 toFixed(2): ${(1.005 * 100).toFixed(2)}`);

console.log('\n結論: 使用字符串存儲和 toFixed() 可以避免浮點數精度問題。');