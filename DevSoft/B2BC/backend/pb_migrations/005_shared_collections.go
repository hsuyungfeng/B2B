package migrations

import (
	"log"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

func init() {
	core.AppMigrations.Register(upSharedCollections, downSharedCollections, "005_shared_collections.go")
}

func upSharedCollections(app core.App) error {
	// 1. 建立 platform_settings collection
	platformSettings := core.NewCollection("platform_settings", "_pb_platform_settings_")
	platformSettings.Type = "base"

	// API Rules: 只有管理員可讀寫
	platformSettings.ListRule = types.Pointer("")   // 僅管理員
	platformSettings.ViewRule = types.Pointer("")   // 僅管理員
	platformSettings.CreateRule = types.Pointer("") // 僅管理員
	platformSettings.UpdateRule = types.Pointer("") // 僅管理員
	platformSettings.DeleteRule = types.Pointer("") // 僅管理員

	platformSettings.Fields.Add(&core.NumberField{
		Name:     "supplier_fee_rate",
		Required: true,
		Min:      types.Pointer(0.0),
		Max:      types.Pointer(1.0),
	})

	platformSettings.Fields.Add(&core.NumberField{
		Name:     "leader_fee_rate",
		Required: true,
		Min:      types.Pointer(0.0),
		Max:      types.Pointer(1.0),
	})

	platformSettings.Fields.Add(&core.NumberField{
		Name:     "consumer_search_radius_km",
		Required: true,
		Min:      types.Pointer(1.0),
		Max:      types.Pointer(50.0),
	})

	platformSettings.Fields.Add(&core.TextField{
		Name:     "platform_name",
		Required: true,
		Max:      100,
	})

	platformSettings.Fields.Add(&core.FileField{
		Name:      "platform_logo",
		MaxSelect: 1,
		MaxSize:   5242880,
		MimeTypes: []string{"image/jpeg", "image/png", "image/gif", "image/webp"},
	})

	if err := app.Save(platformSettings); err != nil {
		return err
	}
	log.Println("✅ 成功建立 platform_settings collection")

	// 2. 建立 platform_fees collection
	platformFees := core.NewCollection("platform_fees", "_pb_platform_fees_")
	platformFees.Type = "base"

	// API Rules: 使用者只能查看自己的費用記錄，管理員可管理所有
	platformFees.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	platformFees.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	platformFees.CreateRule = types.Pointer("") // 僅系統自動建立
	platformFees.UpdateRule = types.Pointer("") // 僅管理員
	platformFees.DeleteRule = types.Pointer("") // 僅管理員

	platformFees.Fields.Add(&core.SelectField{
		Name:      "user_type",
		Required:  true,
		Values:    []string{"supplier", "leader", "consumer"},
		MaxSelect: 1,
	})

	platformFees.Fields.Add(&core.RelationField{
		Name:          "user_id",
		Required:      true,
		CollectionId:  "", // 動態關聯，由 user_type 決定
		MaxSelect:     1,
		CascadeDelete: false,
	})

	platformFees.Fields.Add(&core.TextField{
		Name:     "period",
		Required: true,
		Max:      7, // YYYY-MM
	})

	platformFees.Fields.Add(&core.NumberField{
		Name:     "total_amount",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	platformFees.Fields.Add(&core.NumberField{
		Name:     "fee_amount",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	platformFees.Fields.Add(&core.NumberField{
		Name:     "fee_rate",
		Required: true,
		Min:      types.Pointer(0.0),
		Max:      types.Pointer(1.0),
	})

	platformFees.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"unpaid", "billed", "paid"},
		MaxSelect: 1,
	})

	platformFees.Fields.Add(&core.JSONField{
		Name:     "related_orders",
		Required: false,
	})

	platformFees.Fields.Add(&core.RelationField{
		Name:          "billing_id",
		Required:      false,
		CollectionId:  "", // 關聯 billing_records
		MaxSelect:     1,
		CascadeDelete: false,
	})

	if err := app.Save(platformFees); err != nil {
		return err
	}
	log.Println("✅ 成功建立 platform_fees collection")

	// 3. 建立 billing_records collection
	billingRecords := core.NewCollection("billing_records", "_pb_billing_records_")
	billingRecords.Type = "base"

	// API Rules: 使用者只能查看自己的帳單，管理員可管理所有
	billingRecords.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	billingRecords.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	billingRecords.CreateRule = types.Pointer("") // 僅系統自動建立
	billingRecords.UpdateRule = types.Pointer("") // 僅管理員
	billingRecords.DeleteRule = types.Pointer("") // 僅管理員

	billingRecords.Fields.Add(&core.SelectField{
		Name:      "user_type",
		Required:  true,
		Values:    []string{"supplier", "leader", "consumer"},
		MaxSelect: 1,
	})

	billingRecords.Fields.Add(&core.RelationField{
		Name:          "user_id",
		Required:      true,
		CollectionId:  "", // 動態關聯
		MaxSelect:     1,
		CascadeDelete: false,
	})

	billingRecords.Fields.Add(&core.TextField{
		Name:     "period",
		Required: true,
		Max:      7,
	})

	billingRecords.Fields.Add(&core.NumberField{
		Name:     "total_amount",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	billingRecords.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"unpaid", "paid", "overdue"},
		MaxSelect: 1,
	})

	billingRecords.Fields.Add(&core.DateField{
		Name:     "due_date",
		Required: true,
	})

	billingRecords.Fields.Add(&core.JSONField{
		Name:     "fee_record_ids",
		Required: true,
	})

	if err := app.Save(billingRecords); err != nil {
		return err
	}
	log.Println("✅ 成功建立 billing_records collection")

	// 4. 建立 bonus_logs collection
	bonusLogs := core.NewCollection("bonus_logs", "_pb_bonus_logs_")
	bonusLogs.Type = "base"

	// API Rules: 使用者只能查看自己的購物金記錄
	bonusLogs.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	bonusLogs.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	bonusLogs.CreateRule = types.Pointer("") // 僅系統自動建立
	bonusLogs.UpdateRule = types.Pointer("") // 僅管理員
	bonusLogs.DeleteRule = types.Pointer("") // 僅管理員

	bonusLogs.Fields.Add(&core.SelectField{
		Name:      "user_type",
		Required:  true,
		Values:    []string{"supplier", "leader", "consumer"},
		MaxSelect: 1,
	})

	bonusLogs.Fields.Add(&core.RelationField{
		Name:          "user_id",
		Required:      true,
		CollectionId:  "", // 動態關聯
		MaxSelect:     1,
		CascadeDelete: false,
	})

	bonusLogs.Fields.Add(&core.NumberField{
		Name:     "amount",
		Required: true,
	})

	bonusLogs.Fields.Add(&core.SelectField{
		Name:      "type",
		Required:  true,
		Values:    []string{"order_refund", "promotion", "system_adjustment", "expired"},
		MaxSelect: 1,
	})

	bonusLogs.Fields.Add(&core.TextField{
		Name:     "description",
		Required: false,
		Max:      500,
	})

	bonusLogs.Fields.Add(&core.RelationField{
		Name:          "related_order_id",
		Required:      false,
		CollectionId:  "", // 動態關聯
		MaxSelect:     1,
		CascadeDelete: false,
	})

	bonusLogs.Fields.Add(&core.SelectField{
		Name:      "related_order_type",
		Required:  false,
		Values:    []string{"b2b", "b2c"},
		MaxSelect: 1,
	})

	if err := app.Save(bonusLogs); err != nil {
		return err
	}
	log.Println("✅ 成功建立 bonus_logs collection")

	// 5. 建立 notifications collection
	notifications := core.NewCollection("notifications", "_pb_notifications_")
	notifications.Type = "base"

	// API Rules: 使用者只能查看自己的通知
	notifications.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	notifications.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`)
	notifications.CreateRule = types.Pointer("") // 僅系統自動建立
	notifications.UpdateRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && user_type = 'supplier' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && user_type = 'leader' && user_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && user_type = 'consumer' && user_id = @request.auth.id)
	)`) // 使用者可標記已讀
	notifications.DeleteRule = types.Pointer("") // 僅管理員

	notifications.Fields.Add(&core.SelectField{
		Name:      "user_type",
		Required:  true,
		Values:    []string{"supplier", "leader", "consumer"},
		MaxSelect: 1,
	})

	notifications.Fields.Add(&core.RelationField{
		Name:          "user_id",
		Required:      true,
		CollectionId:  "", // 動態關聯
		MaxSelect:     1,
		CascadeDelete: false,
	})

	notifications.Fields.Add(&core.TextField{
		Name:     "title",
		Required: true,
		Max:      200,
	})

	notifications.Fields.Add(&core.TextField{
		Name:     "content",
		Required: true,
		Max:      2000,
	})

	notifications.Fields.Add(&core.SelectField{
		Name:      "type",
		Required:  true,
		Values:    []string{"order_update", "payment", "system", "promotion"},
		MaxSelect: 1,
	})

	notifications.Fields.Add(&core.BoolField{
		Name:     "read",
		Required: true,
	})

	notifications.Fields.Add(&core.DateField{
		Name:     "sent_at",
		Required: true,
	})

	if err := app.Save(notifications); err != nil {
		return err
	}
	log.Println("✅ 成功建立 notifications collection")

	log.Println("✅ 共用層所有 collections 建立完成")
	return nil
}

func downSharedCollections(app core.App) error {
	collections := []string{"platform_settings", "platform_fees", "billing_records", "bonus_logs", "notifications"}
	for _, name := range collections {
		if _, err := app.DB().DropTable(name).Execute(); err != nil {
			log.Printf("⚠️ 刪除 %s 表格時發生錯誤 (可能不存在): %v", name, err)
		}
	}
	log.Println("✅ 成功刪除共用層 collections")
	return nil
}
