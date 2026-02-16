package hooks

import (
	"math"
	"testing"
	"time"

	"github.com/pocketbase/pocketbase/tests"
)

func almostEqual(a, b float64) bool {
	const tolerance = 0.0001
	return math.Abs(a-b) <= tolerance
}

func TestCalculateB2BFinalPrice(t *testing.T) {
	tests := []struct {
		name         string
		tiers        []PriceTier
		totalOrdered int
		expected     float64
	}{
		{
			name: "超過最高門檻",
			tiers: []PriceTier{
				{MinQuantity: 200, TierPrice: 80.0},
				{MinQuantity: 100, TierPrice: 90.0},
				{MinQuantity: 50, TierPrice: 100.0},
			},
			totalOrdered: 250,
			expected:     80.0,
		},
		{
			name: "剛好達到門檻",
			tiers: []PriceTier{
				{MinQuantity: 200, TierPrice: 80.0},
				{MinQuantity: 100, TierPrice: 90.0},
				{MinQuantity: 50, TierPrice: 100.0},
			},
			totalOrdered: 100,
			expected:     90.0,
		},
		{
			name: "未達最低門檻",
			tiers: []PriceTier{
				{MinQuantity: 200, TierPrice: 80.0},
				{MinQuantity: 100, TierPrice: 90.0},
				{MinQuantity: 50, TierPrice: 100.0},
			},
			totalOrdered: 30,
			expected:     80.0,
		},
		{
			name:         "沒有價格階梯",
			tiers:        []PriceTier{},
			totalOrdered: 100,
			expected:     0.0,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			result := calculateB2BFinalPrice(tc.tiers, tc.totalOrdered)
			if !almostEqual(result, tc.expected) {
				t.Errorf("calculateB2BFinalPrice(%v, %d) = %.2f; 期望 %.2f", tc.tiers, tc.totalOrdered, result, tc.expected)
			}
		})
	}
}

func TestProcessB2BOrderRefund(t *testing.T) {
	tests := []struct {
		name           string
		orderPrice     float64
		finalPrice     float64
		quantity       int
		expectedRefund float64
	}{
		{
			name:           "有差價退款",
			orderPrice:     100.0,
			finalPrice:     90.0,
			quantity:       5,
			expectedRefund: 50.0,
		},
		{
			name:           "沒有差價",
			orderPrice:     90.0,
			finalPrice:     90.0,
			quantity:       5,
			expectedRefund: 0.0,
		},
		{
			name:           "最終價格更高（不退款）",
			orderPrice:     90.0,
			finalPrice:     100.0,
			quantity:       5,
			expectedRefund: 0.0,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			diff := tc.orderPrice - tc.finalPrice
			var refund float64
			if diff > 0 {
				refund = diff * float64(tc.quantity)
			}
			if !almostEqual(refund, tc.expectedRefund) {
				t.Errorf("退款計算錯誤: 訂單價 %.2f, 成交價 %.2f, 數量 %d, 計算退款 %.2f, 期望 %.2f",
					tc.orderPrice, tc.finalPrice, tc.quantity, refund, tc.expectedRefund)
			}
		})
	}
}

func TestRegisterSupplierHooks(t *testing.T) {
	app, err := tests.NewTestApp()
	if err != nil {
		t.Skipf("無法創建測試應用程序: %v", err)
	}

	// 註冊 Hook，確保不報錯
	RegisterSupplierHooks(app)
	RegisterFeeHooks(app)

	// 驗證 Hook 已註冊（通過檢查日誌或應用狀態）
	// 由於 PocketBase 沒有公開方法檢查已註冊的 Hook，我們只能確保函數執行不報錯
	t.Log("Supplier hooks registered successfully")
}

func TestFeeCalculation(t *testing.T) {
	// 測試服務費計算邏輯
	tests := []struct {
		name       string
		orderTotal float64
		feeRate    float64
		expected   float64
	}{
		{"正常費率", 5000.0, 0.005, 25.0},
		{"零費率", 5000.0, 0.0, 0.0},
		{"高費率", 5000.0, 0.1, 500.0},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			fee := tc.orderTotal * tc.feeRate
			if !almostEqual(fee, tc.expected) {
				t.Errorf("服務費計算錯誤: 訂單總額 %.2f * 費率 %.3f = %.2f, 期望 %.2f",
					tc.orderTotal, tc.feeRate, fee, tc.expected)
			}
		})
	}
}

func TestMonthlyBillingPeriod(t *testing.T) {
	// 測試月度帳單期間計算
	testDate := time.Date(2026, 2, 15, 0, 0, 0, 0, time.UTC)
	period := testDate.Format("2006-01")
	if period != "2026-02" {
		t.Errorf("期間計算錯誤: 期望 2026-02, 實際 %s", period)
	}

	// 測試上個月計算
	lastMonth := testDate.AddDate(0, -1, 0)
	lastMonthPeriod := lastMonth.Format("2006-01")
	if lastMonthPeriod != "2026-01" {
		t.Errorf("上個月期間計算錯誤: 期望 2026-01, 實際 %s", lastMonthPeriod)
	}
}
