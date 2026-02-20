package migrations

import (
	"log"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

func init() {
	core.AppMigrations.Register(up, down, "001_auth_collections.go")
}

func up(app core.App) error {
	// 1. 建立 suppliers_auth collection
	suppliersAuth := core.NewAuthCollection("suppliers_auth", "_pb_suppliers_auth_")
	suppliersAuth.ViewRule = types.Pointer("id = @request.auth.id")
	suppliersAuth.CreateRule = types.Pointer("")
	suppliersAuth.UpdateRule = types.Pointer("id = @request.auth.id")

	suppliersAuth.Fields.Add(&core.TextField{
		Name:     "company_name",
		Required: true,
		Max:      255,
	})
	suppliersAuth.Fields.Add(&core.TextField{
		Name:     "tax_id",
		Required: true,
		Max:      50,
	})
	suppliersAuth.Fields.Add(&core.TextField{
		Name:     "address",
		Required: true,
		Max:      500,
	})
	suppliersAuth.Fields.Add(&core.TextField{
		Name:     "contact_person",
		Required: true,
		Max:      100,
	})
	suppliersAuth.Fields.Add(&core.TextField{
		Name:     "phone",
		Required: true,
		Max:      20,
	})
	suppliersAuth.Fields.Add(&core.FileField{
		Name:      "avatar",
		MaxSelect: 1,
		MaxSize:   5242880,
		MimeTypes: []string{"image/jpeg", "image/png", "image/gif"},
	})
	suppliersAuth.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"pending", "active", "suspended"},
		MaxSelect: 1,
	})

	// 2. 建立 leaders_auth collection
	leadersAuth := core.NewAuthCollection("leaders_auth", "_pb_leaders_auth_")
	leadersAuth.ViewRule = types.Pointer("id = @request.auth.id")
	leadersAuth.CreateRule = types.Pointer("")
	leadersAuth.UpdateRule = types.Pointer("id = @request.auth.id")

	leadersAuth.Fields.Add(&core.TextField{
		Name:     "name",
		Required: true,
		Max:      100,
	})
	leadersAuth.Fields.Add(&core.TextField{
		Name:     "area",
		Required: true,
		Max:      100,
	})
	leadersAuth.Fields.Add(&core.NumberField{
		Name:     "latitude",
		Required: true,
	})
	leadersAuth.Fields.Add(&core.NumberField{
		Name:     "longitude",
		Required: true,
	})
	leadersAuth.Fields.Add(&core.NumberField{
		Name:     "radius_km",
		Required: true,
		Min:      types.Pointer(1.0),
		Max:      types.Pointer(50.0),
	})
	leadersAuth.Fields.Add(&core.NumberField{
		Name:     "rating",
		Required: true,
		Min:      types.Pointer(0.0),
		Max:      types.Pointer(5.0),
	})
	leadersAuth.Fields.Add(&core.TextField{
		Name:     "phone",
		Required: true,
		Max:      20,
	})
	leadersAuth.Fields.Add(&core.FileField{
		Name:      "avatar",
		MaxSelect: 1,
		MaxSize:   5242880,
		MimeTypes: []string{"image/jpeg", "image/png", "image/gif"},
	})
	leadersAuth.Fields.Add(&core.SelectField{
		Name:      "status",
		Required:  true,
		Values:    []string{"pending", "active", "suspended"},
		MaxSelect: 1,
	})

	// 3. 建立 consumers_auth collection
	consumersAuth := core.NewAuthCollection("consumers_auth", "_pb_consumers_auth_")
	consumersAuth.ViewRule = types.Pointer("id = @request.auth.id")
	consumersAuth.CreateRule = types.Pointer("")
	consumersAuth.UpdateRule = types.Pointer("id = @request.auth.id")

	consumersAuth.Fields.Add(&core.TextField{
		Name:     "name",
		Required: true,
		Max:      100,
	})
	consumersAuth.Fields.Add(&core.TextField{
		Name:     "address",
		Required: true,
		Max:      500,
	})
	consumersAuth.Fields.Add(&core.NumberField{
		Name:     "latitude",
		Required: true,
	})
	consumersAuth.Fields.Add(&core.NumberField{
		Name:     "longitude",
		Required: true,
	})
	consumersAuth.Fields.Add(&core.TextField{
		Name:     "phone",
		Required: true,
		Max:      20,
	})
	consumersAuth.Fields.Add(&core.FileField{
		Name:      "avatar",
		MaxSelect: 1,
		MaxSize:   5242880,
		MimeTypes: []string{"image/jpeg", "image/png", "image/gif"},
	})

	// 儲存 collections
	if err := app.Save(suppliersAuth); err != nil {
		return err
	}
	if err := app.Save(leadersAuth); err != nil {
		return err
	}
	if err := app.Save(consumersAuth); err != nil {
		return err
	}

	log.Println("✅ 成功建立三個 Auth Collections")
	return nil
}

func down(app core.App) error {
	// 刪除 collections
	collections := []string{"suppliers_auth", "leaders_auth", "consumers_auth"}
	for _, name := range collections {
		if _, err := app.DB().DropTable(name).Execute(); err != nil {
			return err
		}
	}
	log.Println("✅ 成功刪除三個 Auth Collections")
	return nil
}
