package migrations

import (
	"log"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

func init() {
	core.AppMigrations.Register(upB2CCollections, downB2CCollections, "004_b2c_collections.go")
}

func upB2CCollections(app core.App) error {
	// 1. 建立 b2c_products collection
	b2cProducts := core.NewCollection("b2c_products", "_pb_b2c_products_")
	b2cProducts.Type = "base"

	// API Rules:
	// - 團購主只能存取自己的商品
	// - 消費者只能看到狀態為 active 且距離 5km 內的商品 (距離過濾在應用層實現)
	b2cProducts.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && status = 'active')
	)`)
	b2cProducts.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && status = 'active')
	)`)
	b2cProducts.CreateRule = types.Pointer("@request.auth.collectionName = 'leaders_auth'")
	b2cProducts.UpdateRule = types.Pointer(`@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id`)
	b2cProducts.DeleteRule = types.Pointer(`@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id`)

	// 欄位定義
	b2cProducts.Fields.Add(&core.RelationField{
		Name:          "leader_id",
		Required:      true,
		CollectionId:  "", // 關聯 leaders_auth
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2cProducts.Fields.Add(&core.RelationField{
		Name:          "source_b2b_product_id",
		Required:      false,
		CollectionId:  "", // 關聯 b2b_products
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2cProducts.Fields.Add(&core.TextField{
		Name:     "title",
		Required: true,
		Max:      255,
	})

	b2cProducts.Fields.Add(&core.TextField{
		Name:     "description",
		Required: false,
		Max:      2000,
	})

	b2cProducts.Fields.Add(&core.FileField{
		Name:      "images",
		MaxSelect: 10,
		MaxSize:   10485760,
		MimeTypes: []string{"image/jpeg", "image/png", "image/gif", "image/webp"},
	})

	b2cProducts.Fields.Add(&core.NumberField{
		Name:     "retail_price",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2cProducts.Fields.Add(&core.NumberField{
		Name:     "capacity",
		Required: true,
		Min:      types.Pointer(1.0),
	})

	b2cProducts.Fields.Add(&core.NumberField{
		Name:     "total_ordered",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2cProducts.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"draft", "active", "closed", "paused"},
		MaxSelect: 1,
	})

	b2cProducts.Fields.Add(&core.DateField{
		Name:     "time_start",
		Required: true,
	})

	b2cProducts.Fields.Add(&core.DateField{
		Name:     "time_end",
		Required: true,
	})

	if err := app.Save(b2cProducts); err != nil {
		return err
	}
	log.Println("✅ 成功建立 b2c_products collection")

	// 2. 建立 b2c_price_tiers collection
	b2cPriceTiers := core.NewCollection("b2c_price_tiers", "_pb_b2c_price_tiers_")
	b2cPriceTiers.Type = "base"

	// API Rules: 團購主只能存取自己商品的階梯定價，消費者只能看到 active 商品的階梯定價
	b2cPriceTiers.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && product.status = 'active')
	)`)
	b2cPriceTiers.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth' && product.status = 'active')
	)`)
	b2cPriceTiers.CreateRule = types.Pointer("@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id")
	b2cPriceTiers.UpdateRule = types.Pointer("@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id")
	b2cPriceTiers.DeleteRule = types.Pointer("@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id")

	b2cPriceTiers.Fields.Add(&core.RelationField{
		Name:          "product_id",
		Required:      true,
		CollectionId:  "", // 關聯 b2c_products
		MaxSelect:     1,
		CascadeDelete: true,
	})

	b2cPriceTiers.Fields.Add(&core.NumberField{
		Name:     "min_quantity",
		Required: true,
		Min:      types.Pointer(1.0),
	})

	b2cPriceTiers.Fields.Add(&core.NumberField{
		Name:     "price",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	if err := app.Save(b2cPriceTiers); err != nil {
		return err
	}
	log.Println("✅ 成功建立 b2c_price_tiers collection")

	// 3. 建立 pickup_points collection
	pickupPoints := core.NewCollection("pickup_points", "_pb_pickup_points_")
	pickupPoints.Type = "base"

	// API Rules: 團購主只能存取自己的取貨點，消費者只能看到 active 的取貨點
	pickupPoints.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth')
	)`)
	pickupPoints.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id) ||
		(@request.auth.collectionName = 'consumers_auth')
	)`)
	pickupPoints.CreateRule = types.Pointer("@request.auth.collectionName = 'leaders_auth'")
	pickupPoints.UpdateRule = types.Pointer(`@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id`)
	pickupPoints.DeleteRule = types.Pointer(`@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id`)

	pickupPoints.Fields.Add(&core.RelationField{
		Name:          "leader_id",
		Required:      true,
		CollectionId:  "", // 關聯 leaders_auth
		MaxSelect:     1,
		CascadeDelete: true,
	})

	pickupPoints.Fields.Add(&core.TextField{
		Name:     "name",
		Required: true,
		Max:      100,
	})

	pickupPoints.Fields.Add(&core.TextField{
		Name:     "address",
		Required: true,
		Max:      500,
	})

	pickupPoints.Fields.Add(&core.NumberField{
		Name:     "latitude",
		Required: true,
	})

	pickupPoints.Fields.Add(&core.NumberField{
		Name:     "longitude",
		Required: true,
	})

	pickupPoints.Fields.Add(&core.TextField{
		Name:     "contact_phone",
		Required: true,
		Max:      20,
	})

	pickupPoints.Fields.Add(&core.TextField{
		Name:     "opening_hours",
		Required: false,
		Max:      200,
	})

	pickupPoints.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"active", "inactive", "temporary_closed"},
		MaxSelect: 1,
	})

	if err := app.Save(pickupPoints); err != nil {
		return err
	}
	log.Println("✅ 成功建立 pickup_points collection")

	// 4. 建立 b2c_orders collection
	b2cOrders := core.NewCollection("b2c_orders", "_pb_b2c_orders_")
	b2cOrders.Type = "base"

	// API Rules:
	// - 消費者只能看到自己的訂單
	// - 團購主只能看到自己商品的訂單
	b2cOrders.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'consumers_auth' && consumer_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id)
	)`)
	b2cOrders.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'consumers_auth' && consumer_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id)
	)`)
	b2cOrders.CreateRule = types.Pointer("@request.auth.collectionName = 'consumers_auth'")
	b2cOrders.UpdateRule = types.Pointer(`(
		(@request.auth.collectionName = 'consumers_auth' && consumer_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && product.leader_id = @request.auth.id)
	)`)
	b2cOrders.DeleteRule = types.Pointer("") // 一般不允許刪除訂單

	b2cOrders.Fields.Add(&core.RelationField{
		Name:          "product_id",
		Required:      true,
		CollectionId:  "", // 關聯 b2c_products
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2cOrders.Fields.Add(&core.RelationField{
		Name:          "consumer_id",
		Required:      true,
		CollectionId:  "", // 關聯 consumers_auth
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2cOrders.Fields.Add(&core.RelationField{
		Name:          "pickup_point_id",
		Required:      false,
		CollectionId:  "", // 關聯 pickup_points
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2cOrders.Fields.Add(&core.NumberField{
		Name:     "quantity",
		Required: true,
		Min:      types.Pointer(1.0),
	})

	b2cOrders.Fields.Add(&core.NumberField{
		Name:     "unit_price",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2cOrders.Fields.Add(&core.NumberField{
		Name:     "total_amount",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2cOrders.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"pending", "confirmed", "ready_for_pickup", "picked_up", "cancelled"},
		MaxSelect: 1,
	})

	b2cOrders.Fields.Add(&core.DateField{
		Name:     "order_date",
		Required: true,
	})

	b2cOrders.Fields.Add(&core.DateField{
		Name:     "pickup_date",
		Required: false,
	})

	b2cOrders.Fields.Add(&core.TextField{
		Name:     "notes",
		Required: false,
		Max:      500,
	})

	if err := app.Save(b2cOrders); err != nil {
		return err
	}
	log.Println("✅ 成功建立 b2c_orders collection")

	log.Println("✅ B2C 層所有 collections 建立完成")
	return nil
}

func downB2CCollections(app core.App) error {
	collections := []string{"b2c_products", "b2c_price_tiers", "pickup_points", "b2c_orders"}
	for _, name := range collections {
		if _, err := app.DB().DropTable(name).Execute(); err != nil {
			log.Printf("⚠️ 刪除 %s 表格時發生錯誤 (可能不存在): %v", name, err)
		}
	}
	log.Println("✅ 成功刪除 B2C 層 collections")
	return nil
}
