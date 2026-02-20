package migrations

import (
	"log"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

func init() {
	core.AppMigrations.Register(upB2BCollections, downB2BCollections, "003_b2b_collections.go")
}

func upB2BCollections(app core.App) error {
	// 1. 建立 b2b_products collection
	b2bProducts := core.NewCollection("b2b_products", "_pb_b2b_products_")
	b2bProducts.Type = "base"

	// API Rules: 供應商只能存取自己的商品，團購主只能看到狀態為 active 的商品
	// 規則邏輯:
	// - 供應商: supplier_id = @request.auth.id
	// - 團購主: status = 'active'
	// - 管理員: 無限制 (superuser)
	b2bProducts.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && supplier_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && status = 'active')
	)`)
	b2bProducts.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && supplier_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && status = 'active')
	)`)
	b2bProducts.CreateRule = types.Pointer("@request.auth.collectionName = 'suppliers_auth'")
	b2bProducts.UpdateRule = types.Pointer(`@request.auth.collectionName = 'suppliers_auth' && supplier_id = @request.auth.id`)
	b2bProducts.DeleteRule = types.Pointer(`@request.auth.collectionName = 'suppliers_auth' && supplier_id = @request.auth.id`)

	// 欄位定義 (根據 unified-pb-collections.md)
	b2bProducts.Fields.Add(&core.RelationField{
		Name:          "supplier_id",
		Required:      true,
		CollectionId:  "", // 將在建立 collection 後設置
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2bProducts.Fields.Add(&core.TextField{
		Name:     "title",
		Required: true,
		Max:      255,
	})

	b2bProducts.Fields.Add(&core.TextField{
		Name:     "description",
		Required: false,
		Max:      2000,
	})

	b2bProducts.Fields.Add(&core.FileField{
		Name:      "images",
		MaxSelect: 10,
		MaxSize:   10485760, // 10MB
		MimeTypes: []string{"image/jpeg", "image/png", "image/gif", "image/webp"},
	})

	b2bProducts.Fields.Add(&core.NumberField{
		Name:     "base_price",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2bProducts.Fields.Add(&core.NumberField{
		Name:     "capacity",
		Required: true,
		Min:      types.Pointer(1.0),
	})

	b2bProducts.Fields.Add(&core.NumberField{
		Name:     "total_ordered",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2bProducts.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"draft", "active", "closed", "paused"},
		MaxSelect: 1,
	})

	b2bProducts.Fields.Add(&core.DateField{
		Name:     "time_start",
		Required: true,
	})

	b2bProducts.Fields.Add(&core.DateField{
		Name:     "time_end",
		Required: true,
	})

	b2bProducts.Fields.Add(&core.RelationField{
		Name:          "category_id",
		Required:      false,
		CollectionId:  "", // 將在建立 b2b_categories 後設置
		MaxSelect:     1,
		CascadeDelete: false,
	})

	// 儲存 b2b_products
	if err := app.Save(b2bProducts); err != nil {
		return err
	}
	log.Println("✅ 成功建立 b2b_products collection")

	// 2. 建立 b2b_price_tiers collection
	b2bPriceTiers := core.NewCollection("b2b_price_tiers", "_pb_b2b_price_tiers_")
	b2bPriceTiers.Type = "base"

	// API Rules: 供應商只能存取自己商品的階梯定價，團購主只能看到 active 商品的階梯定價
	b2bPriceTiers.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && product.status = 'active')
	)`)
	b2bPriceTiers.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && product.status = 'active')
	)`)
	b2bPriceTiers.CreateRule = types.Pointer("@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id")
	b2bPriceTiers.UpdateRule = types.Pointer("@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id")
	b2bPriceTiers.DeleteRule = types.Pointer("@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id")

	b2bPriceTiers.Fields.Add(&core.RelationField{
		Name:          "product_id",
		Required:      true,
		CollectionId:  "", // 將在建立 b2b_products 後設置
		MaxSelect:     1,
		CascadeDelete: true,
	})

	b2bPriceTiers.Fields.Add(&core.NumberField{
		Name:     "min_quantity",
		Required: true,
		Min:      types.Pointer(1.0),
	})

	b2bPriceTiers.Fields.Add(&core.NumberField{
		Name:     "price",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	if err := app.Save(b2bPriceTiers); err != nil {
		return err
	}
	log.Println("✅ 成功建立 b2b_price_tiers collection")

	// 3. 建立 b2b_categories collection
	b2bCategories := core.NewCollection("b2b_categories", "_pb_b2b_categories_")
	b2bCategories.Type = "base"

	// API Rules: 所有角色可讀，只有管理員可寫
	b2bCategories.ListRule = types.Pointer("@request.auth.id != \"\"")
	b2bCategories.ViewRule = types.Pointer("@request.auth.id != \"\"")
	b2bCategories.CreateRule = types.Pointer("") // 僅管理員
	b2bCategories.UpdateRule = types.Pointer("") // 僅管理員
	b2bCategories.DeleteRule = types.Pointer("") // 僅管理員

	b2bCategories.Fields.Add(&core.TextField{
		Name:     "name",
		Required: true,
		Max:      100,
	})

	b2bCategories.Fields.Add(&core.RelationField{
		Name:          "parent_id",
		Required:      false,
		CollectionId:  "", // 自我關聯
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2bCategories.Fields.Add(&core.NumberField{
		Name:     "level",
		Required: true,
		Min:      types.Pointer(1.0),
		Max:      types.Pointer(3.0),
	})

	if err := app.Save(b2bCategories); err != nil {
		return err
	}
	log.Println("✅ 成功建立 b2b_categories collection")

	// 4. 建立 b2b_orders collection
	b2bOrders := core.NewCollection("b2b_orders", "_pb_b2b_orders_")
	b2bOrders.Type = "base"

	// API Rules:
	// - 供應商只能看到自己商品的訂單
	// - 團購主只能看到自己的訂單
	b2bOrders.ListRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id)
	)`)
	b2bOrders.ViewRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id)
	)`)
	b2bOrders.CreateRule = types.Pointer("@request.auth.collectionName = 'leaders_auth'")
	b2bOrders.UpdateRule = types.Pointer(`(
		(@request.auth.collectionName = 'suppliers_auth' && product.supplier_id = @request.auth.id) ||
		(@request.auth.collectionName = 'leaders_auth' && leader_id = @request.auth.id)
	)`)
	b2bOrders.DeleteRule = types.Pointer("") // 一般不允許刪除訂單

	b2bOrders.Fields.Add(&core.RelationField{
		Name:          "product_id",
		Required:      true,
		CollectionId:  "", // 關聯 b2b_products
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2bOrders.Fields.Add(&core.RelationField{
		Name:          "leader_id",
		Required:      true,
		CollectionId:  "", // 關聯 leaders_auth
		MaxSelect:     1,
		CascadeDelete: false,
	})

	b2bOrders.Fields.Add(&core.NumberField{
		Name:     "quantity",
		Required: true,
		Min:      types.Pointer(1.0),
	})

	b2bOrders.Fields.Add(&core.NumberField{
		Name:     "unit_price",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2bOrders.Fields.Add(&core.NumberField{
		Name:     "total_amount",
		Required: true,
		Min:      types.Pointer(0.0),
	})

	b2bOrders.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"pending", "confirmed", "shipped", "delivered", "cancelled"},
		MaxSelect: 1,
	})

	b2bOrders.Fields.Add(&core.DateField{
		Name:     "order_date",
		Required: true,
	})

	b2bOrders.Fields.Add(&core.DateField{
		Name:     "expected_delivery_date",
		Required: false,
	})

	b2bOrders.Fields.Add(&core.TextField{
		Name:     "notes",
		Required: false,
		Max:      500,
	})

	if err := app.Save(b2bOrders); err != nil {
		return err
	}
	log.Println("✅ 成功建立 b2b_orders collection")

	log.Println("✅ B2B 層所有 collections 建立完成")
	return nil
}

func downB2BCollections(app core.App) error {
	// 刪除 collections
	collections := []string{"b2b_products", "b2b_price_tiers", "b2b_categories", "b2b_orders"}
	for _, name := range collections {
		if _, err := app.DB().DropTable(name).Execute(); err != nil {
			// 可能已經不存在
			log.Printf("⚠️ 刪除 %s 表格時發生錯誤 (可能不存在): %v", name, err)
		}
	}
	log.Println("✅ 成功刪除 B2B 層 collections")
	return nil
}
