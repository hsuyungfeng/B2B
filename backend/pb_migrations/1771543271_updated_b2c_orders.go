package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("pbc_402327220")
		if err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(1, []byte(`{
			"autogeneratePattern": "",
			"hidden": false,
			"id": "text939375981",
			"max": 100,
			"min": 0,
			"name": "consumer_id",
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
		if err := collection.Fields.AddMarshaledJSONAt(2, []byte(`{
			"autogeneratePattern": "",
			"hidden": false,
			"id": "text1166304858",
			"max": 100,
			"min": 0,
			"name": "product_id",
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
			"id": "text1930776276",
			"max": 100,
			"min": 0,
			"name": "leader_id",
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
		if err := collection.Fields.AddMarshaledJSONAt(4, []byte(`{
			"hidden": false,
			"id": "number2683508278",
			"max": null,
			"min": 1,
			"name": "quantity",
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
			"id": "number1106926802",
			"max": null,
			"min": 0,
			"name": "unit_price",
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
				"pending",
				"confirmed",
				"ready_for_pickup",
				"picked_up",
				"cancelled"
			]
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(8, []byte(`{
			"hidden": false,
			"id": "date3882814829",
			"max": "",
			"min": "",
			"name": "order_date",
			"presentable": false,
			"required": true,
			"system": false,
			"type": "date"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(9, []byte(`{
			"hidden": false,
			"id": "date3570634520",
			"max": "",
			"min": "",
			"name": "pickup_date",
			"presentable": false,
			"required": false,
			"system": false,
			"type": "date"
		}`)); err != nil {
			return err
		}

		// add field
		if err := collection.Fields.AddMarshaledJSONAt(10, []byte(`{
			"hidden": false,
			"id": "select1580793482",
			"maxSelect": 1,
			"name": "payment_status",
			"presentable": false,
			"required": true,
			"system": false,
			"type": "select",
			"values": [
				"unpaid",
				"paid",
				"refunded"
			]
		}`)); err != nil {
			return err
		}

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("pbc_402327220")
		if err != nil {
			return err
		}

		// remove field
		collection.Fields.RemoveById("text939375981")

		// remove field
		collection.Fields.RemoveById("text1166304858")

		// remove field
		collection.Fields.RemoveById("text1930776276")

		// remove field
		collection.Fields.RemoveById("number2683508278")

		// remove field
		collection.Fields.RemoveById("number1106926802")

		// remove field
		collection.Fields.RemoveById("number1186288468")

		// remove field
		collection.Fields.RemoveById("select2063623452")

		// remove field
		collection.Fields.RemoveById("date3882814829")

		// remove field
		collection.Fields.RemoveById("date3570634520")

		// remove field
		collection.Fields.RemoveById("select1580793482")

		return app.Save(collection)
	})
}
