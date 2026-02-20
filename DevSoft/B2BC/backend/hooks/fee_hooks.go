package hooks

import (
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/hook"
)

// RegisterFeeHooks 註冊平台服務費計算相關的 Hook
func RegisterFeeHooks(app core.App) {
	// 當 B2B 訂單完成時計算供應商服務費
	app.OnRecordUpdateRequest("b2b_orders").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			// 檢查是否是 b2b_orders collection
			if e.Collection == nil || e.Collection.Name != "b2b_orders" {
				return e.Next()
			}

			record := e.Record
			status := record.GetString("status")

			// 如果狀態是 completed，計算服務費
			if status == "completed" {
				if err := calculateSupplierFee(app, record); err != nil {
					log.Printf("計算供應商服務費失敗: %v", err)
				}
			}
			return e.Next()
		},
	})

	// 當 B2C 訂單完成時計算團購主服務費
	app.OnRecordUpdateRequest("b2c_orders").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			// 檢查是否是 b2c_orders collection
			if e.Collection == nil || e.Collection.Name != "b2c_orders" {
				return e.Next()
			}

			record := e.Record
			status := record.GetString("status")

			// 如果狀態是 completed，計算服務費
			if status == "completed" {
				if err := calculateLeaderFee(app, record); err != nil {
					log.Printf("計算團購主服務費失敗: %v", err)
				}
			}
			return e.Next()
		},
	})

	// 每月1號自動生成服務費帳單
	app.OnServe().Bind(&hook.Handler[*core.ServeEvent]{
		Func: func(e *core.ServeEvent) error {
			// 啟動時檢查是否是每月1號
			now := time.Now()
			if now.Day() == 1 {
				go generateMonthlyBilling(app, now)
			}

			// 設置定時任務每天檢查
			go func() {
				ticker := time.NewTicker(24 * time.Hour)
				defer ticker.Stop()

				for range ticker.C {
					now := time.Now()
					if now.Day() == 1 {
						generateMonthlyBilling(app, now)
					}
				}
			}()

			return e.Next()
		},
	})

	log.Println("平台服務費 Hook 已註冊")
}

// calculateSupplierFee 計算供應商服務費
func calculateSupplierFee(app core.App, order *core.Record) error {
	// 獲取訂單資訊
	orderId := order.Id
	supplierId := order.GetString("supplier_id")
	finalPrice := order.GetFloat("final_price")
	quantity := order.GetInt("quantity")

	if finalPrice <= 0 || quantity <= 0 {
		return fmt.Errorf("訂單 %s 金額或數量為0，跳過服務費計算", orderId)
	}

	// 計算訂單總額
	orderTotal := finalPrice * float64(quantity)

	// 獲取平台設定中的供應商費率
	settings, err := app.FindFirstRecordByFilter("platform_settings", "1=1")
	if err != nil {
		return fmt.Errorf("無法獲取平台設定: %w", err)
	}

	// 供應商費率 (預設 0.5%)
	feeRate := settings.GetFloat("supplier_fee_rate")
	if feeRate <= 0 {
		feeRate = 0.005 // 0.5%
	}

	// 計算服務費
	feeAmount := orderTotal * feeRate

	// 如果服務費低於最小金額，設為最小金額
	minFee := settings.GetFloat("min_supplier_fee")
	if minFee > 0 && feeAmount < minFee {
		feeAmount = minFee
	}

	// 創建服務費記錄
	return createPlatformFee(app, "supplier", supplierId, feeAmount, feeRate, orderTotal, orderId, "b2b")
}

// calculateLeaderFee 計算團購主服務費
func calculateLeaderFee(app core.App, order *core.Record) error {
	// 獲取訂單資訊
	orderId := order.Id
	leaderId := order.GetString("leader_id")
	finalPrice := order.GetFloat("final_price")
	quantity := order.GetInt("quantity")

	if finalPrice <= 0 || quantity <= 0 {
		return fmt.Errorf("訂單 %s 金額或數量為0，跳過服務費計算", orderId)
	}

	// 計算訂單總額
	orderTotal := finalPrice * float64(quantity)

	// 獲取平台設定中的團購主費率
	settings, err := app.FindFirstRecordByFilter("platform_settings", "1=1")
	if err != nil {
		return fmt.Errorf("無法獲取平台設定: %w", err)
	}

	// 團購主費率 (預設 0.3%)
	feeRate := settings.GetFloat("leader_fee_rate")
	if feeRate <= 0 {
		feeRate = 0.003 // 0.3%
	}

	// 計算服務費
	feeAmount := orderTotal * feeRate

	// 如果服務費低於最小金額，設為最小金額
	minFee := settings.GetFloat("min_leader_fee")
	if minFee > 0 && feeAmount < minFee {
		feeAmount = minFee
	}

	// 創建服務費記錄
	return createPlatformFee(app, "leader", leaderId, feeAmount, feeRate, orderTotal, orderId, "b2c")
}

// createPlatformFee 創建平台服務費記錄
func createPlatformFee(app core.App, userType, userId string, feeAmount, feeRate, orderTotal float64, orderId, orderType string) error {
	// 獲取當前月份 (YYYY-MM)
	currentMonth := time.Now().Format("2006-01")

	// 檢查是否已存在該用戶當月的服務費記錄
	// 安全過濾：轉義單引號防止 SQL 注入
	safeUserId := strings.ReplaceAll(userId, "'", "''")
	safeUserType := strings.ReplaceAll(userType, "'", "''")
	safeCurrentMonth := strings.ReplaceAll(currentMonth, "'", "''")
	filter := fmt.Sprintf("user_id = '%s' && user_type = '%s' && period = '%s'", safeUserId, safeUserType, safeCurrentMonth)
	existingFees, err := app.FindRecordsByFilter("platform_fees", filter, "created", 10, 0)
	if err != nil {
		return fmt.Errorf("查詢現有服務費失敗: %w", err)
	}

	var feeRecord *core.Record
	if len(existingFees) > 0 {
		// 更新現有記錄
		feeRecord = existingFees[0]
		currentTotal := feeRecord.GetFloat("total_amount")
		currentFee := feeRecord.GetFloat("fee_amount")

		feeRecord.Set("total_amount", currentTotal+orderTotal)
		feeRecord.Set("fee_amount", currentFee+feeAmount)
		feeRecord.Set("updated", time.Now().Format(time.RFC3339))
	} else {
		// 獲取 platform_fees collection
		collection, err := app.FindCollectionByNameOrId("platform_fees")
		if err != nil {
			return fmt.Errorf("獲取 platform_fees collection 失敗: %w", err)
		}

		// 創建新記錄
		feeRecord = core.NewRecord(collection)
		feeRecord.Set("user_id", userId)
		feeRecord.Set("user_type", userType)
		feeRecord.Set("period", currentMonth)
		feeRecord.Set("total_amount", orderTotal)
		feeRecord.Set("fee_amount", feeAmount)
		feeRecord.Set("fee_rate", feeRate)
		feeRecord.Set("status", "unpaid")
		feeRecord.Set("created", time.Now().Format(time.RFC3339))
		feeRecord.Set("updated", time.Now().Format(time.RFC3339))
	}

	// 添加訂單ID到關聯訂單列表
	relatedOrders := feeRecord.GetStringSlice("related_orders")
	relatedOrders = append(relatedOrders, orderId)
	feeRecord.Set("related_orders", relatedOrders)

	// 保存記錄
	if err := app.Save(feeRecord); err != nil {
		return fmt.Errorf("保存服務費記錄失敗: %w", err)
	}

	log.Printf("創建服務費記錄: user_type=%s, user_id=%s, fee=%.2f, rate=%.3f%%, order_total=%.2f",
		userType, userId, feeAmount, feeRate*100, orderTotal)

	return nil
}

// generateMonthlyBilling 生成月度帳單
func generateMonthlyBilling(app core.App, billingDate time.Time) {
	// 計算上個月的期間
	lastMonth := billingDate.AddDate(0, -1, 0)
	period := lastMonth.Format("2006-01")

	log.Printf("開始生成 %s 月度帳單", period)

	// 查找所有待處理的服務費記錄
	// 安全過濾：轉義單引號防止 SQL 注入
	safePeriod := strings.ReplaceAll(period, "'", "''")
	filter := fmt.Sprintf("period = '%s' && status = 'unpaid'", safePeriod)
	unpaidFees, err := app.FindRecordsByFilter("platform_fees", filter, "created", 1000, 0)
	if err != nil {
		log.Printf("查找待處理服務費失敗: %v", err)
		return
	}

	// 為每個供應商/團購主生成帳單
	userBillingMap := make(map[string]map[string]interface{}) // key: userType_userId

	for _, fee := range unpaidFees {
		userType := fee.GetString("user_type")
		userId := fee.GetString("user_id")
		key := userType + "_" + userId

		if _, exists := userBillingMap[key]; !exists {
			userBillingMap[key] = map[string]interface{}{
				"user_type":   userType,
				"user_id":     userId,
				"total_fee":   0.0,
				"fee_records": []string{},
				"period":      period,
			}
		}

		billing := userBillingMap[key]
		billing["total_fee"] = billing["total_fee"].(float64) + fee.GetFloat("fee_amount")
		records := billing["fee_records"].([]string)
		records = append(records, fee.Id)
		billing["fee_records"] = records
	}

	// 為每個用戶創建帳單記錄
	for _, billing := range userBillingMap {
		userType := billing["user_type"].(string)
		userId := billing["user_id"].(string)
		totalFee := billing["total_fee"].(float64)
		feeRecords := billing["fee_records"].([]string)

		if totalFee <= 0 {
			continue
		}

		// 獲取 billing_records collection
		billingCollection, err := app.FindCollectionByNameOrId("billing_records")
		if err != nil {
			log.Printf("獲取 billing_records collection 失敗: %v", err)
			continue
		}

		// 創建帳單記錄
		billingRecord := core.NewRecord(billingCollection)
		billingRecord.Set("user_id", userId)
		billingRecord.Set("user_type", userType)
		billingRecord.Set("period", period)
		billingRecord.Set("total_amount", totalFee)
		billingRecord.Set("status", "unpaid")
		billingRecord.Set("due_date", billingDate.AddDate(0, 0, 15).Format(time.RFC3339)) // 15天後到期
		billingRecord.Set("fee_record_ids", feeRecords)
		billingRecord.Set("created", time.Now().Format(time.RFC3339))
		billingRecord.Set("updated", time.Now().Format(time.RFC3339))

		if err := app.Save(billingRecord); err != nil {
			log.Printf("創建帳單記錄失敗 (user_type=%s, user_id=%s): %v", userType, userId, err)
			continue
		}

		log.Printf("生成帳單: user_type=%s, user_id=%s, 總金額=%.2f, 到期日=%s",
			userType, userId, totalFee, billingRecord.GetString("due_date"))

		// 更新服務費記錄狀態為已開單
		for _, feeId := range feeRecords {
			if fee, err := app.FindRecordById("platform_fees", feeId); err == nil {
				fee.Set("status", "billed")
				fee.Set("billing_id", billingRecord.Id)
				fee.Set("updated", time.Now().Format(time.RFC3339))
				app.Save(fee)
			}
		}
	}

	log.Printf("月度帳單生成完成: 共生成 %d 筆帳單", len(userBillingMap))
}
