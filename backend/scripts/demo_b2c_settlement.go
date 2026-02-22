package main

import (
	"fmt"
)

// 測試 B2C 結標邏輯
func main() {
	fmt.Println("=== B2C 結標機制測試 ===")

	// 測試案例 1: 基本結標邏輯
	testCase1()

	// 測試案例 2: 價格階梯計算
	testCase2()

	// 測試案例 3: 差價退款計算
	testCase3()

	fmt.Println("\n=== 測試完成 ===")
}

// 測試案例 1: 基本結標邏輯
func testCase1() {
	fmt.Println("\n測試案例 1: 基本結標邏輯")

	// 模擬商品資料
	product := map[string]interface{}{
		"id":            "test_product_001",
		"title":         "測試商品 A",
		"total_ordered": 150,
		"leader_id":     "test_leader_001",
		"status":        "closed",
	}

	// 模擬價格階梯
	tiers := []map[string]interface{}{
		{"min_quantity": 200, "tier_price": 80.0},
		{"min_quantity": 100, "tier_price": 90.0},
		{"min_quantity": 50, "tier_price": 100.0},
		{"min_quantity": 0, "tier_price": 120.0},
	}

	// 計算最終價格
	finalPrice := calculateFinalPrice(tiers, 150)
	fmt.Printf("商品: %s\n", product["title"])
	fmt.Printf("總訂購量: %d\n", product["total_ordered"])
	fmt.Printf("最終成交價: %.2f\n", finalPrice)

	// 驗證結果
	expectedPrice := 90.0
	if finalPrice == expectedPrice {
		fmt.Println("✅ 價格計算正確")
	} else {
		fmt.Printf("❌ 價格計算錯誤: 期望 %.2f, 實際 %.2f\n", expectedPrice, finalPrice)
	}
}

// 測試案例 2: 價格階梯計算
func testCase2() {
	fmt.Println("\n測試案例 2: 價格階梯計算")

	testCases := []struct {
		name         string
		tiers        []map[string]interface{}
		totalOrdered int
		expected     float64
	}{
		{
			name: "超過最高門檻",
			tiers: []map[string]interface{}{
				{"min_quantity": 200, "tier_price": 80.0},
				{"min_quantity": 100, "tier_price": 90.0},
				{"min_quantity": 50, "tier_price": 100.0},
			},
			totalOrdered: 250,
			expected:     80.0,
		},
		{
			name: "剛好達到門檻",
			tiers: []map[string]interface{}{
				{"min_quantity": 200, "tier_price": 80.0},
				{"min_quantity": 100, "tier_price": 90.0},
				{"min_quantity": 50, "tier_price": 100.0},
			},
			totalOrdered: 100,
			expected:     90.0,
		},
		{
			name: "未達最低門檻",
			tiers: []map[string]interface{}{
				{"min_quantity": 200, "tier_price": 80.0},
				{"min_quantity": 100, "tier_price": 90.0},
				{"min_quantity": 50, "tier_price": 100.0},
			},
			totalOrdered: 30,
			expected:     100.0, // 應該取最後一個階梯（最高價格）
		},
		{
			name:         "沒有價格階梯",
			tiers:        []map[string]interface{}{},
			totalOrdered: 100,
			expected:     0.0,
		},
	}

	for _, tc := range testCases {
		result := calculateFinalPrice(tc.tiers, tc.totalOrdered)
		if result == tc.expected {
			fmt.Printf("✅ %s: 正確 (%.2f)\n", tc.name, result)
		} else {
			fmt.Printf("❌ %s: 錯誤 (期望 %.2f, 實際 %.2f)\n", tc.name, tc.expected, result)
		}
	}
}

// 測試案例 3: 差價退款計算
func testCase3() {
	fmt.Println("\n測試案例 3: 差價退款計算")

	testCases := []struct {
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
			expectedRefund: 50.0, // (100-90)*5 = 50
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
		{
			name:           "大量訂單退款",
			orderPrice:     120.0,
			finalPrice:     80.0,
			quantity:       100,
			expectedRefund: 4000.0, // (120-80)*100 = 4000
		},
	}

	for _, tc := range testCases {
		refund := calculateRefund(tc.orderPrice, tc.finalPrice, tc.quantity)
		if refund == tc.expectedRefund {
			fmt.Printf("✅ %s: 正確 (%.2f)\n", tc.name, refund)
		} else {
			fmt.Printf("❌ %s: 錯誤 (期望 %.2f, 實際 %.2f)\n", tc.name, tc.expectedRefund, refund)
		}
	}
}

// 計算最終價格
func calculateFinalPrice(tiers []map[string]interface{}, totalOrdered int) float64 {
	// 需要先按門檻排序（從高到低）
	// 但為了簡單起見，我們假設 tiers 已經按 min_quantity 從大到小排序

	// 檢查每個階梯
	for _, tier := range tiers {
		minQuantity := int(tier["min_quantity"].(int))
		if totalOrdered >= minQuantity {
			return tier["tier_price"].(float64)
		}
	}

	// 未達任何門檻，取最高價格（最後一個階梯）
	if len(tiers) > 0 {
		// 假設最後一個階梯是門檻最低、價格最高的
		return tiers[len(tiers)-1]["tier_price"].(float64)
	}

	return 0.0
}

// 計算差價退款
func calculateRefund(orderPrice, finalPrice float64, quantity int) float64 {
	diff := orderPrice - finalPrice
	if diff > 0 {
		return diff * float64(quantity)
	}
	return 0.0
}

// 模擬 B2C 結標流程
func simulateB2CSettlement() {
	fmt.Println("\n=== 模擬完整 B2C 結標流程 ===")

	// 1. 商品資訊
	product := map[string]interface{}{
		"id":            "sim_product_001",
		"title":         "模擬商品",
		"total_ordered": 180,
		"leader_id":     "sim_leader_001",
		"status":        "closed",
	}

	// 2. 價格階梯
	tiers := []map[string]interface{}{
		{"min_quantity": 200, "tier_price": 75.0},
		{"min_quantity": 150, "tier_price": 85.0},
		{"min_quantity": 100, "tier_price": 95.0},
		{"min_quantity": 50, "tier_price": 110.0},
	}

	// 3. 訂單資料
	orders := []map[string]interface{}{
		{
			"id":                  "order_001",
			"consumer_id":         "consumer_001",
			"tier_price_at_order": 110.0,
			"quantity":            50,
		},
		{
			"id":                  "order_002",
			"consumer_id":         "consumer_002",
			"tier_price_at_order": 95.0,
			"quantity":            80,
		},
		{
			"id":                  "order_003",
			"consumer_id":         "consumer_003",
			"tier_price_at_order": 110.0,
			"quantity":            50,
		},
	}

	// 4. 計算最終價格
	finalPrice := calculateFinalPrice(tiers, product["total_ordered"].(int))
	fmt.Printf("最終成交價: %.2f\n", finalPrice)

	// 5. 處理每筆訂單
	totalRefund := 0.0
	totalRevenue := 0.0

	for _, order := range orders {
		orderPrice := order["tier_price_at_order"].(float64)
		quantity := order["quantity"].(int)
		consumerId := order["consumer_id"].(string)

		// 計算差價退款
		refund := calculateRefund(orderPrice, finalPrice, quantity)
		if refund > 0 {
			fmt.Printf("  消費者 %s: 退款 %.2f (訂單價 %.2f → 成交價 %.2f, 數量 %d)\n",
				consumerId, refund, orderPrice, finalPrice, quantity)
			totalRefund += refund
		}

		// 計算營收
		revenue := finalPrice * float64(quantity)
		totalRevenue += revenue
	}

	// 6. 計算平台手續費
	feeRate := 0.05 // 5%
	platformFee := totalRevenue * feeRate

	// 7. 輸出結果
	fmt.Printf("\n結標結果:\n")
	fmt.Printf("  總訂購量: %d\n", product["total_ordered"])
	fmt.Printf("  總營收: %.2f\n", totalRevenue)
	fmt.Printf("  總退款: %.2f\n", totalRefund)
	fmt.Printf("  平台手續費 (%.1f%%): %.2f\n", feeRate*100, platformFee)
	fmt.Printf("  團購主淨收入: %.2f\n", totalRevenue-platformFee)

	// 8. 驗證
	if finalPrice == 85.0 {
		fmt.Println("\n✅ 最終價格驗證正確")
	} else {
		fmt.Printf("\n❌ 最終價格驗證錯誤: 期望 85.0, 實際 %.2f\n", finalPrice)
	}

	if totalRefund == 2750.0 { // (110-85)*50 + (95-85)*80 + (110-85)*50 = 1250 + 800 + 1250 = 3300
		fmt.Println("✅ 總退款驗證正確")
	} else {
		fmt.Printf("❌ 總退款驗證錯誤: 期望 2750.0, 實際 %.2f\n", totalRefund)
	}
}
