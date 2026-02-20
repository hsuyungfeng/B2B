package hooks

import (
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/hook"
)

// RegisterECPayHooks 註冊綠界支付相關的 Hook
func RegisterECPayHooks(app core.App) {
	// 綠界支付回調端點 (可由前端或綠界調用)
	app.OnServe().Bind(&hook.Handler[*core.ServeEvent]{
		Func: func(e *core.ServeEvent) error {
			// 綠界支付結果通知回調
			e.Router.POST("/api/ecpay/callback", func(e *core.RequestEvent) error {
				handleECPayCallback(app, e.Response, e.Request)
				return nil
			})

			// 綠界支付訂單查詢
			e.Router.GET("/api/ecpay/order/:id", func(e *core.RequestEvent) error {
				handleECPayOrderQuery(app, e.Response, e.Request)
				return nil
			})

			log.Println("綠界支付 API 端點已註冊")
			return e.Next()
		},
	})

	// 當訂單創建時自動創建支付記錄
	app.OnRecordCreateRequest("b2c_orders").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			return createPaymentRecordForOrder(app, e.Record, "b2c")
		},
	})

	app.OnRecordCreateRequest("b2b_orders").Bind(&hook.Handler[*core.RecordRequestEvent]{
		Func: func(e *core.RecordRequestEvent) error {
			return createPaymentRecordForOrder(app, e.Record, "b2b")
		},
	})

	log.Println("綠界支付 Hook 已註冊")
}

// handleECPayCallback 處理綠界支付結果通知
func handleECPayCallback(app core.App, w http.ResponseWriter, r *http.Request) {
	// 解析綠界回調參數
	if err := r.ParseForm(); err != nil {
		http.Error(w, "解析表單失敗", http.StatusBadRequest)
		return
	}

	params := make(map[string]string)
	for key, values := range r.Form {
		if len(values) > 0 {
			params[key] = values[0]
		}
	}

	// 這裡應該驗證綠界的檢查碼
	// verifyCheckMacValue(params)

	merchantTradeNo := params["MerchantTradeNo"]
	tradeNo := params["TradeNo"]
	rtnCode := params["RtnCode"]
	paymentDate := params["PaymentDate"]
	tradeAmt := params["TradeAmt"]

	log.Printf("綠界支付回調: MerchantTradeNo=%s, RtnCode=%s, TradeAmt=%s", merchantTradeNo, rtnCode, tradeAmt)

	// 更新支付記錄狀態
	if rtnCode == "1" || rtnCode == "10100073" {
		// 支付成功
		updatePaymentStatus(app, merchantTradeNo, tradeNo, "paid", paymentDate, tradeAmt)
		w.Write([]byte("1|OK"))
	} else {
		// 支付失敗
		updatePaymentStatus(app, merchantTradeNo, tradeNo, "failed", "", tradeAmt)
		w.Write([]byte("0|FAIL"))
	}
}

// handleECPayOrderQuery 處理綠界支付訂單查詢
func handleECPayOrderQuery(app core.App, w http.ResponseWriter, r *http.Request) {
	orderId := r.PathValue("id")
	if orderId == "" {
		http.Error(w, "缺少訂單ID", http.StatusBadRequest)
		return
	}

	// 查詢支付記錄
	// 安全過濾：轉義單引號防止 SQL 注入
	safeOrderId := strings.ReplaceAll(orderId, "'", "''")
	filter := fmt.Sprintf("order_id = '%s' && order_type = 'b2c'", safeOrderId)
	records, err := app.FindRecordsByFilter("payment_records", filter, "-created", 10, 0)

	if err != nil {
		http.Error(w, "查詢失敗", http.StatusInternalServerError)
		return
	}

	if len(records) == 0 {
		http.Error(w, "未找到支付記錄", http.StatusNotFound)
		return
	}

	record := records[0]
	response := map[string]any{
		"id":             record.Id,
		"order_id":       record.GetString("order_id"),
		"order_type":     record.GetString("order_type"),
		"amount":         record.GetFloat("amount"),
		"payment_method": record.GetString("payment_method"),
		"status":         record.GetString("status"),
		"paid_at":        record.GetString("paid_at"),
		"transaction_id": record.GetString("transaction_id"),
		"created":        record.GetString("created"),
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	// 這裡應該使用 JSON 序列化，簡化處理
	w.Write([]byte(`{"status":"ok","data":` + fmt.Sprintf("%v", response) + `}`))
}

// createPaymentRecordForOrder 為訂單創建支付記錄
func createPaymentRecordForOrder(app core.App, orderRecord *core.Record, orderType string) error {
	// 獲取訂單資訊
	orderId := orderRecord.Id
	var userId, userType string
	var amount float64

	if orderType == "b2c" {
		userId = orderRecord.GetString("consumer_id")
		userType = "consumer"
		amount = orderRecord.GetFloat("retail_price") * float64(orderRecord.GetInt("quantity"))
	} else {
		userId = orderRecord.GetString("leader_id")
		userType = "leader"
		amount = orderRecord.GetFloat("tier_price_at_order") * float64(orderRecord.GetInt("quantity"))
	}

	// 獲取 payment_records collection
	collection, err := app.FindCollectionByNameOrId("payment_records")
	if err != nil {
		return fmt.Errorf("獲取 payment_records collection 失敗: %w", err)
	}

	// 創建支付記錄
	paymentRecord := core.NewRecord(collection)
	paymentRecord.Set("order_id", orderId)
	paymentRecord.Set("order_type", orderType)
	paymentRecord.Set("user_id", userId)
	paymentRecord.Set("user_type", userType)
	paymentRecord.Set("amount", amount)
	paymentRecord.Set("payment_method", "pending") // 等待用戶選擇支付方式
	paymentRecord.Set("status", "pending")
	paymentRecord.Set("created", time.Now().Format(time.RFC3339))
	paymentRecord.Set("updated", time.Now().Format(time.RFC3339))

	if err := app.Save(paymentRecord); err != nil {
		log.Printf("創建支付記錄失敗: %v", err)
		return err
	}

	log.Printf("為訂單 %s 創建支付記錄成功", orderId)
	return nil
}

// updatePaymentStatus 更新支付狀態
func updatePaymentStatus(app core.App, merchantTradeNo, transactionId, status, paymentDate, amount string) {
	// 查找對應的支付記錄
	// 安全過濾：轉義單引號防止 SQL 注入
	safeMerchantTradeNo := strings.ReplaceAll(merchantTradeNo, "'", "''")
	filter := fmt.Sprintf("order_id = '%s'", safeMerchantTradeNo)
	records, err := app.FindRecordsByFilter("payment_records", filter, "-created", 1, 0)

	if err != nil || len(records) == 0 {
		log.Printf("找不到對應的支付記錄: %s", merchantTradeNo)
		return
	}

	record := records[0]
	record.Set("status", status)
	record.Set("transaction_id", transactionId)
	record.Set("updated", time.Now().Format(time.RFC3339))

	if status == "paid" && paymentDate != "" {
		// 嘗試解析綠界支付日期格式 (yyyy/MM/dd HH:mm:ss)
		if parsedTime, err := time.Parse("2006/01/02 15:04:05", paymentDate); err == nil {
			record.Set("paid_at", parsedTime.Format(time.RFC3339))
		}
	}

	if amount != "" {
		// 可以更新實際支付金額
		// record.Set("amount", amount)
	}

	if err := app.Save(record); err != nil {
		log.Printf("更新支付狀態失敗: %v", err)
		return
	}

	log.Printf("支付記錄 %s 狀態更新為 %s", merchantTradeNo, status)
}
