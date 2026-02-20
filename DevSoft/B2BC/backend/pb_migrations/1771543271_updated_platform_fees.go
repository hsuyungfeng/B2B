package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("pbc_3450837809")
		if err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(1, []byte(`{
			"hidden": false,
			"id": "select4133428192",
			"maxSelect": 1,
			"name": "user_type",
			"presentable": false,
			"required": true,
			"system": false,
			"type": "select",
			"values": [
				"supplier",
				"leader",
				"consumer"
			]
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(2, []byte(`{
			"autogeneratePattern": "",
			"hidden": false,
			"id": "text2809058197",
			"max": 100,
			"min": 0,
			"name": "user_id",
			"pattern": "",
			"presentable": false,
			"primaryKey": false,
			"required": true,
			"system": false,
			"type": "text"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(3, []byte(`{
			"autogeneratePattern": "",
			"hidden": false,
			"id": "text3317178062",
			"max": 7,
			"min": 0,
			"name": "period",
			"pattern": "^\\d{4}-\\d{2}$",
			"presentable": false,
			"primaryKey": false,
			"required": true,
			"system": false,
			"type": "text"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(4, []byte(`{
			"hidden": false,
			"id": "number1186288468",
			"max": null,
			"min": 0,
			"name": "total_amount",
			"onlyInt": false,
			"presentable": false,
			"required": true,
			"system": false,
			"type": "number"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(5, []byte(`{
			"hidden": false,
			"id": "number1534213834",
			"max": null,
			"min": 0,
			"name": "fee_amount",
			"onlyInt": false,
			"presentable": false,
			"required": true,
			"system": false,
			"type": "number"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(6, []byte(`{
			"hidden": false,
			"id": "number3069850561",
			"max": null,
			"min": 0,
			"name": "fee_rate",
			"onlyInt": false,
			"presentable": false,
			"required": true,
			"system": false,
			"type": "number"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(7, []byte(`{
			"hidden": false,
			"id": "select2063623452",
			"maxSelect": 1,
			"name": "status",
			"presentable": false,
			"required": true,
			"system": false,
			"type": "select",
			"values": [
				"unpaid",
				"billed",
				"paid"
			]
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(8, []byte(`{
			"hidden": false,
			"id": "json1239647560",
			"maxSize": 0,
			"name": "related_orders",
			"presentable": false,
			"required": false,
			"system": false,
			"type": "json"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(9, []byte(`{
			"autogeneratePattern": "",
			"hidden": false,
			"id": "text990010503",
			"max": 100,
			"min": 0,
			"name": "billing_id",
			"pattern": "",
			"presentable": false,
			"primaryKey": false,
			"required": false,
			"system": false,
			"type": "text"
		}`)); err != nil {
			return err
		}

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("pbc_3450837809")
		if err != nil {
			return err
		}

		// remove field
		collection.Fields.RemoveById("select4133428192")

		// remove field
		collection.Fields.RemoveById("text2809058197")

		// remove field
		collection.Fields.RemoveById("text3317178062")

		// remove field
		collection.Fields.RemoveById("number1186288468")

		// remove field
		collection.Fields.RemoveById("number1534213834")

		// remove field
		collection.Fields.RemoveById("number3069850561")

		// remove field
		collection.Fields.RemoveById("select2063623452")

		// remove field
		collection.Fields.RemoveById("json1239647560")

		// remove field
		collection.Fields.RemoveById("text990010503")

		return app.Save(collection)
	})
}
