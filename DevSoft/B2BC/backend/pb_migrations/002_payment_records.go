package migrations

import (
	"log"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

func init() {
	core.AppMigrations.Register(upPaymentRecords, downPaymentRecords, "002_payment_records.go")
}

func upPaymentRecords(app core.App) error {
	// 建立 payment_records collection
	paymentRecords := core.NewCollection("payment_records", "_pb_payment_records_")

	// 基本設定
	paymentRecords.Type = "base"
	paymentRecords.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	paymentRecords.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	paymentRecords.CreateRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	paymentRecords.UpdateRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	paymentRecords.DeleteRule = types.Pointer("")

	// 欄位定義
	// order_id - 訂單關聯（可以是 b2b_orders 或 b2c_orders）
	paymentRecords.Fields.Add(&core.RelationField{
		Name:          "order_id",
		Required:      true,
		CollectionId:  "", // 動態關聯，實際由 order_type 決定
		MaxSelect:     1,
		CascadeDelete: false,
	})

	// order_type - 訂單類型：b2b 或 b2c
	paymentRecords.Fields.Add(&core.SelectField{
		Name:      "order_type",
		Required:  true,
		Values:    []string{"b2b", "b2c"},
		MaxSelect: 1,
	})

	// user_type - 用戶類型：supplier, leader, consumer
	paymentRecords.Fields.Add(&core.SelectField{
		Name:      "user_type",
		Required:  true,
		Values:    []string{"supplier", "leader", "consumer"},
		MaxSelect: 1,
	})

	// user_id - 用戶ID（關聯到對應的 auth collection）
	paymentRecords.Fields.Add(&core.RelationField{
		Name:          "user_id",
		Required:      true,
		CollectionId:  "", // 動態關聯，實際由 user_type 決定
		MaxSelect:     1,
		CascadeDelete: false,
	})

	// amount - 金額
	paymentRecords.Fields.Add(&core.NumberField{
		Name:     "amount",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	// payment_method - 支付方式
	paymentRecords.Fields.Add(&core.SelectField{
		Name:      "payment_method",
		Required:  true,
		Values:    []string{"cash", "transfer", "ecpay", "linepay", "applepay", "googlepay", "credit_card", "other"},
		MaxSelect: 1,
	})

	// status - 支付狀態
	paymentRecords.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"pending", "paid", "failed", "refunded", "cancelled"},
		MaxSelect: 1,
	})

	// paid_at - 支付時間
	paymentRecords.Fields.Add(&core.DateField{
		Name:     "paid_at",
		Required: false,
	})

	// transaction_id - 交易ID（第三方支付用）
	paymentRecords.Fields.Add(&core.TextField{
		Name:     "transaction_id",
		Required: false,
		Max:      100,
	})

	// notes - 備註
	paymentRecords.Fields.Add(&core.TextField{
		Name:     "notes",
		Required: false,
		Max:      500,
	})

	// 建立 collection
	if err := app.Save(paymentRecords); err != nil {
		return err
	}

	log.Println("✅ 成功建立 payment_records collection")
	return nil
}

func downPaymentRecords(app core.App) error {
	// 刪除 payment_records collection
	if _, err := app.DB().DropTable("payment_records").Execute(); err != nil {
		// 可能已經不存在
		log.Printf("⚠️ 刪除 payment_records 表格時發生錯誤 (可能不存在): %v", err)
	}

	log.Println("✅ 成功刪除 payment_records collection")
	return nil
}
