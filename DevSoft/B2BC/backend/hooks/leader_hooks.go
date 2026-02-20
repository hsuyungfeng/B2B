package hooks

import (
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/hook"
)

// RegisterLeaderHooks 註冊 B2C 結標相關的 Hook
func RegisterLeaderHooks(app core.App) {
	// 當 b2c_products 狀態變為 "closed" 時觸發結標
	app.OnRecordUpdateRequest("b2c_products").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			if e.Collection == nil || e.Collection.Name != "b2c_products" {
				return e.Next()
			}

			if e.Record.GetString("status") != "closed" {
				return e.Next()
			}

			log.Printf("B2C 結標觸發: 商品 %s 狀態變更為 closed", e.Record.Id)
			return handleB2CSettlement(app, e.Record)
		},
	})

	// 當 b2c_products 時間結束時自動結標
	app.OnRecordUpdateRequest("b2c_products").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			if e.Collection == nil || e.Collection.Name != "b2c_products" {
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
				log.Printf("B2C 自動結標: 商品 %s 時間已結束", e.Record.Id)
				e.Record.Set("status", "closed")
				if err := app.Save(e.Record); err != nil {
					log.Printf("自動結標失敗: %v", err)
				}
			}

			return e.Next()
		},
	})

	log.Println("B2C 結標 Hook 已註冊")
}

// handleB2CSettlement 處理 B2C 結標邏輯
func handleB2CSettlement(app core.App, product *core.Record) error {
	productId := product.Id
	totalOrdered := product.GetInt("total_ordered")
	leaderId := product.GetString("leader_id")

	log.Printf("開始處理 B2C 結標: 商品 %s, 總訂購量 %d, 團購主 %s", productId, totalOrdered, leaderId)

	// 1. 獲取 B2C 價格階梯
	tiers, err := getB2CPriceTiers(app, productId)
	if err != nil {
		return fmt.Errorf("獲取價格階梯失敗: %w", err)
	}

	if len(tiers) == 0 {
		log.Printf("商品 %s 沒有定義價格階梯，跳過結標", productId)
		return nil
	}

	// 2. 計算最終成交價
	finalPrice := calculateB2CFinalPrice(tiers, totalOrdered)
	log.Printf("最終成交價計算: %.2f", finalPrice)

	// 3. 獲取所有 B2C 訂單
	orders, err := getB2CActiveOrders(app, productId)
	if err != nil {
		return fmt.Errorf("獲取訂單失敗: %w", err)
	}

	log.Printf("找到 %d 筆 B2C 訂單需要處理", len(orders))

	// 4. 處理每筆訂單
	for _, order := range orders {
		if err := processB2COrder(app, order, finalPrice); err != nil {
			log.Printf("處理訂單 %s 失敗: %v", order.Id, err)
			continue
		}
	}

	// 5. 發送通知給消費者
	if err := sendSettlementNotifications(app, product, orders); err != nil {
		log.Printf("發送通知失敗: %v", err)
	}

	// 7. 更新商品狀態為已結標
	product.Set("status", "settled")
	if err := app.Save(product); err != nil {
		return fmt.Errorf("更新商品狀態失敗: %w", err)
	}

	log.Printf("B2C 結標完成: 商品 %s", productId)
	return nil
}

// getB2CPriceTiers 獲取 B2C 價格階梯
func getB2CPriceTiers(app core.App, productId string) ([]PriceTier, error) {
	// 安全過濾：轉義單引號防止 SQL 注入
	safeProductId := strings.ReplaceAll(productId, "'", "''")
	filter := fmt.Sprintf("product_id = '%s'", safeProductId)
	records, err := app.FindRecordsByFilter("b2c_price_tiers", filter, "-min_quantity", 0, 0)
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

// getB2CActiveOrders 獲取 B2C 活躍訂單
func getB2CActiveOrders(app core.App, productId string) ([]*core.Record, error) {
	// 安全過濾：轉義單引號防止 SQL 注入
	safeProductId := strings.ReplaceAll(productId, "'", "''")
	filter := fmt.Sprintf("product_id = '%s' && status = 'confirmed'", safeProductId)
	records, err := app.FindRecordsByFilter("b2c_orders", filter, "created", 0, 0)
	if err != nil {
		return nil, err
	}

	return records, nil
}

// calculateB2CFinalPrice 計算 B2C 最終成交價
func calculateB2CFinalPrice(tiers []PriceTier, totalOrdered int) float64 {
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

// processB2COrder 處理單筆 B2C 訂單
func processB2COrder(app core.App, order *core.Record, finalPrice float64) error {
	orderPriceAtOrder := order.GetFloat("tier_price_at_order")
	quantity := order.GetInt("quantity")
	consumerId := order.GetString("consumer_id")

	// 計算差價
	diff := orderPriceAtOrder - finalPrice

	// 如果有差價，退回消費者購物金
	if diff > 0 {
		refundAmount := diff * float64(quantity)
		log.Printf("訂單 %s: 差價退款 %.2f 給消費者 %s", order.Id, refundAmount, consumerId)

		// 添加購物金記錄
		if err := addBonusToConsumer(app, consumerId, refundAmount, order.Id, "b2c_refund"); err != nil {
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

// addBonusToConsumer 添加購物金給消費者
func addBonusToConsumer(app core.App, consumerId string, amount float64, orderId, reason string) error {
	// 獲取 bonus_logs collection
	collection, err := app.FindCollectionByNameOrId("bonus_logs")
	if err != nil {
		// 如果不存在，跳過購物金記錄
		log.Printf("bonus_logs collection 不存在，跳過購物金記錄")
		return nil
	}

	record := core.NewRecord(collection)
	record.Set("user_id", consumerId)
	record.Set("user_type", "consumer")
	record.Set("amount", amount)
	record.Set("order_id", orderId)
	record.Set("reason", reason)
	record.Set("status", "completed")

	if err := app.Save(record); err != nil {
		return fmt.Errorf("保存購物金記錄失敗: %w", err)
	}

	return nil
}

// sendSettlementNotifications 發送結標通知
func sendSettlementNotifications(app core.App, product *core.Record, orders []*core.Record) error {
	productTitle := product.GetString("title")

	// 發送通知給消費者
	for _, order := range orders {
		consumerId := order.GetString("consumer_id")
		finalPrice := order.GetFloat("final_price")

		message := fmt.Sprintf("您的訂單已結標！商品「%s」最終成交價為 %.2f 元，差價已退回購物金。請前往取貨點取貨。", productTitle, finalPrice)

		if err := createNotification(app, "consumer", consumerId, "結標通知", message); err != nil {
			log.Printf("發送通知給消費者 %s 失敗: %v", consumerId, err)
		}
	}

	// 發送通知給團購主
	leaderId := product.GetString("leader_id")
	leaderMessage := fmt.Sprintf("您的商品「%s」已結標，共 %d 筆訂單。平台手續費已計算，請查看帳單。", productTitle, len(orders))

	if err := createNotification(app, "leader", leaderId, "結標完成", leaderMessage); err != nil {
		log.Printf("發送通知給團購主 %s 失敗: %v", leaderId, err)
	}

	return nil
}

// createNotification 創建通知記錄
func createNotification(app core.App, userType, userId, title, message string) error {
	collection, err := app.FindCollectionByNameOrId("notifications")
	if err != nil {
		log.Printf("notifications collection 不存在，跳過通知")
		return nil
	}

	record := core.NewRecord(collection)
	record.Set("user_type", userType)
	record.Set("user_id", userId)
	record.Set("title", title)
	record.Set("message", message)
	record.Set("type", "system")
	record.Set("status", "unread")
	record.Set("created", time.Now().Format(time.RFC3339))

	if err := app.Save(record); err != nil {
		return fmt.Errorf("保存通知失敗: %w", err)
	}

	return nil
}

// PriceTier 價格階梯結構
type PriceTier struct {
	Id          string
	MinQuantity int
	TierPrice   float64
}
