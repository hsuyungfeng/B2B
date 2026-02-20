package hooks

import (
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/hook"
)

// RegisterSupplierHooks 註冊 B2B 結標相關的 Hook
func RegisterSupplierHooks(app core.App) {
	// 當 b2b_products 狀態變為 "closed" 時觸發結標
	app.OnRecordUpdateRequest("b2b_products").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			if e.Collection == nil || e.Collection.Name != "b2b_products" {
				return e.Next()
			}

			if e.Record.GetString("status") != "closed" {
				return e.Next()
			}

			log.Printf("B2B 結標觸發: 商品 %s 狀態變更為 closed", e.Record.Id)
			return handleB2BSettlement(app, e.Record)
		},
	})

	// 當 b2b_products 時間結束時自動結標
	app.OnRecordUpdateRequest("b2b_products").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			if e.Collection == nil || e.Collection.Name != "b2b_products" {
				return e.Next()
			}

			timeEndStr := e.Record.GetString("time_end")
			if timeEndStr == "" {
				return e.Next()
			}

			timeEnd, err := time.Parse(time.RFC3339, timeEndStr)
			if err != nil {
				return e.Next()
			}

			// 如果時間已過但狀態還是 active，自動變更為 closed
			if timeEnd.Before(time.Now()) && e.Record.GetString("status") == "active" {
				log.Printf("B2B 自動結標: 商品 %s 時間已結束", e.Record.Id)
				e.Record.Set("status", "closed")
				if err := app.Save(e.Record); err != nil {
					log.Printf("自動結標失敗: %v", err)
				}
			}

			return e.Next()
		},
	})

	log.Println("B2B 結標 Hook 已註冊")
}

// handleB2BSettlement 處理 B2B 結標邏輯
func handleB2BSettlement(app core.App, product *core.Record) error {
	productId := product.Id
	totalOrdered := product.GetInt("total_ordered")
	supplierId := product.GetString("supplier_id")

	log.Printf("開始處理 B2B 結標: 商品 %s, 總訂購量 %d, 供應商 %s", productId, totalOrdered, supplierId)

	// 1. 獲取 B2B 價格階梯
	tiers, err := getB2BPriceTiers(app, productId)
	if err != nil {
		return fmt.Errorf("獲取價格階梯失敗: %w", err)
	}

	if len(tiers) == 0 {
		log.Printf("商品 %s 沒有定義價格階梯，跳過結標", productId)
		return nil
	}

	// 2. 計算最終成交價
	finalPrice := calculateB2BFinalPrice(tiers, totalOrdered)
	log.Printf("最終成交價計算: %.2f", finalPrice)

	// 3. 獲取所有 B2B 訂單
	orders, err := getB2BActiveOrders(app, productId)
	if err != nil {
		return fmt.Errorf("獲取訂單失敗: %w", err)
	}

	log.Printf("找到 %d 筆 B2B 訂單需要處理", len(orders))

	// 4. 處理每筆訂單
	for _, order := range orders {
		if err := processB2BOrder(app, order, finalPrice); err != nil {
			log.Printf("處理訂單 %s 失敗: %v", order.Id, err)
			continue
		}
	}

	// 5. 計算平台服務費（向供應商收費）
	if err := calculateSupplierPlatformFee(app, product, orders, finalPrice, totalOrdered); err != nil {
		log.Printf("計算平台服務費失敗: %v", err)
	}

	// 6. 發送通知給團購主
	if err := sendB2BSettlementNotifications(app, product, orders); err != nil {
		log.Printf("發送通知失敗: %v", err)
	}

	// 7. 更新商品狀態為已結標
	product.Set("status", "settled")
	if err := app.Save(product); err != nil {
		return fmt.Errorf("更新商品狀態失敗: %w", err)
	}

	log.Printf("B2B 結標完成: 商品 %s", productId)
	return nil
}

// getB2BPriceTiers 獲取 B2B 價格階梯
func getB2BPriceTiers(app core.App, productId string) ([]PriceTier, error) {
	// 安全過濾：轉義單引號防止 SQL 注入
	safeProductId := strings.ReplaceAll(productId, "'", "''")
	filter := fmt.Sprintf("product_id = '%s'", safeProductId)
	records, err := app.FindRecordsByFilter("b2b_price_tiers", filter, "-min_quantity", 0, 0)
	if err != nil {
		return nil, err
	}

	var tiers []PriceTier
	for _, record := range records {
		tiers = append(tiers, PriceTier{
			Id:          record.Id,
			MinQuantity: record.GetInt("min_quantity"),
			TierPrice:   record.GetFloat("tier_price"),
		})
	}

	return tiers, nil
}

// getB2BActiveOrders 獲取 B2B 活躍訂單
func getB2BActiveOrders(app core.App, productId string) ([]*core.Record, error) {
	// 安全過濾：轉義單引號防止 SQL 注入
	safeProductId := strings.ReplaceAll(productId, "'", "''")
	filter := fmt.Sprintf("product_id = '%s' && status = 'confirmed'", safeProductId)
	records, err := app.FindRecordsByFilter("b2b_orders", filter, "created", 0, 0)
	if err != nil {
		return nil, err
	}

	return records, nil
}

// calculateB2BFinalPrice 計算 B2B 最終成交價
func calculateB2BFinalPrice(tiers []PriceTier, totalOrdered int) float64 {
	// 排序：數量由大到小
	for _, tier := range tiers {
		if totalOrdered >= tier.MinQuantity {
			return tier.TierPrice
		}
	}

	// 未達任何門檻，取最高價（第一個階梯）
	if len(tiers) > 0 {
		return tiers[0].TierPrice
	}

	return 0
}

// processB2BOrder 處理單筆 B2B 訂單
func processB2BOrder(app core.App, order *core.Record, finalPrice float64) error {
	orderPriceAtOrder := order.GetFloat("tier_price_at_order")
	quantity := order.GetInt("quantity")
	leaderId := order.GetString("leader_id")

	// 計算差價
	diff := orderPriceAtOrder - finalPrice

	// 如果有差價，退回團購主購物金
	if diff > 0 {
		refundAmount := diff * float64(quantity)
		log.Printf("訂單 %s: 差價退款 %.2f 給團購主 %s", order.Id, refundAmount, leaderId)

		// 添加購物金記錄
		if err := addBonusToLeader(app, leaderId, refundAmount, order.Id, "b2b_refund"); err != nil {
			return fmt.Errorf("添加購物金失敗: %w", err)
		}
	}

	// 更新訂單狀態和最終價格
	order.Set("final_price", finalPrice)
	order.Set("status", "completed")
	order.Set("settled_at", time.Now().Format(time.RFC3339))

	if err := app.Save(order); err != nil {
		return fmt.Errorf("更新訂單失敗: %w", err)
	}

	return nil
}

// addBonusToLeader 添加購物金給團購主
func addBonusToLeader(app core.App, leaderId string, amount float64, orderId, reason string) error {
	// 獲取 bonus_logs collection
	collection, err := app.FindCollectionByNameOrId("bonus_logs")
	if err != nil {
		// 如果不存在，跳過購物金記錄
		log.Printf("bonus_logs collection 不存在，跳過購物金記錄")
		return nil
	}

	record := core.NewRecord(collection)
	record.Set("user_id", leaderId)
	record.Set("user_type", "leader")
	record.Set("amount", amount)
	record.Set("order_id", orderId)
	record.Set("reason", reason)
	record.Set("status", "completed")

	if err := app.Save(record); err != nil {
		return fmt.Errorf("保存購物金記錄失敗: %w", err)
	}

	return nil
}

// calculateSupplierPlatformFee 計算供應商平台服務費
func calculateSupplierPlatformFee(app core.App, product *core.Record, orders []*core.Record, finalPrice float64, totalOrdered int) error {
	// 獲取平台設定
	_, err := app.FindCollectionByNameOrId("platform_settings")
	if err != nil {
		log.Printf("platform_settings collection 不存在，跳過服務費計算")
		return nil
	}

	records, err := app.FindRecordsByFilter("platform_settings", "", "created", 1, 0)
	if err != nil || len(records) == 0 {
		log.Printf("找不到平台設定，跳過服務費計算")
		return nil
	}

	settings := records[0]
	supplierFeeRate := settings.GetFloat("supplier_fee_rate")

	// 計算訂單總金額
	orderTotal := finalPrice * float64(totalOrdered)

	// 計算服務費
	fee := orderTotal * supplierFeeRate

	log.Printf("供應商服務費計算: 訂單總額 %.2f * 費率 %.4f = 服務費 %.2f", orderTotal, supplierFeeRate, fee)

	// 創建服務費記錄
	return createPlatformFeeRecord(app, "supplier", product.GetString("supplier_id"), fee, supplierFeeRate, orderTotal, product.Id)
}

// createPlatformFeeRecord 創建平台服務費記錄
func createPlatformFeeRecord(app core.App, userType, userId string, fee, feeRate, orderTotal float64, productId string) error {
	collection, err := app.FindCollectionByNameOrId("platform_fees")
	if err != nil {
		log.Printf("platform_fees collection 不存在，跳過服務費記錄")
		return nil
	}

	record := core.NewRecord(collection)
	record.Set("user_type", userType)
	record.Set("user_id", userId)
	record.Set("fee_amount", fee)
	record.Set("fee_rate", feeRate)
	record.Set("order_total", orderTotal)
	record.Set("product_id", productId)
	record.Set("status", "pending")
	record.Set("due_date", time.Now().AddDate(0, 1, 0).Format(time.RFC3339)) // 一個月後到期

	if err := app.Save(record); err != nil {
		return fmt.Errorf("保存服務費記錄失敗: %w", err)
	}

	return nil
}

// sendB2BSettlementNotifications 發送 B2B 結標通知
func sendB2BSettlementNotifications(app core.App, product *core.Record, orders []*core.Record) error {
	productTitle := product.GetString("title")

	// 發送通知給團購主
	for _, order := range orders {
		leaderId := order.GetString("leader_id")
		finalPrice := order.GetFloat("final_price")

		message := fmt.Sprintf("您的進貨訂單已結標！商品「%s」最終成交價為 %.2f 元，差價已退回購物金。", productTitle, finalPrice)

		if err := createNotification(app, "leader", leaderId, "B2B 結標通知", message); err != nil {
			log.Printf("發送通知給團購主 %s 失敗: %v", leaderId, err)
		}
	}

	// 發送通知給供應商
	supplierId := product.GetString("supplier_id")
	supplierMessage := fmt.Sprintf("您的商品「%s」已結標，共 %d 筆訂單。平台服務費已計算，請查看帳單。", productTitle, len(orders))

	if err := createNotification(app, "supplier", supplierId, "商品結標完成", supplierMessage); err != nil {
		log.Printf("發送通知給供應商 %s 失敗: %v", supplierId, err)
	}

	return nil
}
