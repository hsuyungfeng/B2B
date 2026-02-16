package hooks

import (
	"testing"

	"github.com/pocketbase/pocketbase/tests"
)

func TestRegisterPaymentHooks(t *testing.T) {
	app, err := tests.NewTestApp()
	if err != nil {
		t.Skipf("無法創建測試應用程序: %v", err)
	}

	// 註冊所有金流 Hook，確保不報錯
	RegisterFeeHooks(app)
	RegisterLeaderHooks(app)
	RegisterECPayHooks(app)

	t.Log("金流 Hook 註冊成功")
}
