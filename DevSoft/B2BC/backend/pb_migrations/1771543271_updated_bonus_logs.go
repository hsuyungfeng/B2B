package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("pbc_3606950382")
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
			"hidden": false,
			"id": "number2392944706",
			"max": null,
			"min": null,
			"name": "amount",
			"onlyInt": false,
			"presentable": false,
			"required": true,
			"system": false,
			"type": "number"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(4, []byte(`{
			"hidden": false,
			"id": "number389218067",
			"max": null,
			"min": null,
			"name": "balance_after",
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
			"id": "select2363381545",
			"maxSelect": 1,
			"name": "type",
			"presentable": false,
			"required": true,
			"system": false,
			"type": "select",
			"values": [
				"deposit",
				"withdraw",
				"refund",
				"reward",
				"penalty"
			]
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(6, []byte(`{
			"autogeneratePattern": "",
			"hidden": false,
			"id": "text723264405",
			"max": 100,
			"min": 0,
			"name": "related_order_id",
			"pattern": "",
			"presentable": false,
			"primaryKey": false,
			"required": false,
			"system": false,
			"type": "text"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(7, []byte(`{
			"autogeneratePattern": "",
			"hidden": false,
			"id": "text18589324",
			"max": 500,
			"min": 0,
			"name": "notes",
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
		collection, err := app.FindCollectionByNameOrId("pbc_3606950382")
		if err != nil {
			return err
		}

		// remove field
		collection.Fields.RemoveById("select4133428192")

		// remove field
		collection.Fields.RemoveById("text2809058197")

		// remove field
		collection.Fields.RemoveById("number2392944706")

		// remove field
		collection.Fields.RemoveById("number389218067")

		// remove field
		collection.Fields.RemoveById("select2363381545")

		// remove field
		collection.Fields.RemoveById("text723264405")

		// remove field
		collection.Fields.RemoveById("text18589324")

		return app.Save(collection)
	})
}
