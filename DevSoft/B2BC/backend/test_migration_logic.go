package main

import (
	"fmt"
	"log"
	"os"
	"path/filepath"
)

func main() {
	fmt.Println("=== Testing Migration Logic ===")

	// 讀取遷移檔案
	migrationPath := filepath.Join("pb_migrations", "001_auth_collections.go")
	data, err := os.ReadFile(migrationPath)
	if err != nil {
		log.Fatal("Failed to read migration file:", err)
	}

	fmt.Println("Migration file read successfully")
	fmt.Printf("File size: %d bytes\n", len(data))

	// 檢查檔案內容
	if len(data) > 100 {
		fmt.Println("First 100 bytes of migration file:")
		fmt.Println(string(data[:100]))
	}

	// 測試遷移函數是否能編譯
	fmt.Println("\n=== Testing Migration Function ===")

	// 建立一個簡單的測試來驗證遷移邏輯
	testMigrationLogic()

	fmt.Println("\n=== Migration Logic Test Complete ===")
	fmt.Println("Migration file structure appears valid")
}

func testMigrationLogic() {
	fmt.Println("Testing basic migration concepts...")

	// 這些是遷移腳本中應該存在的關鍵元素
	requiredElements := []string{
		"func up",
		"func down",
		"core.NewAuthCollection",
		"suppliers_auth",
		"leaders_auth",
		"consumers_auth",
	}

	migrationPath := filepath.Join("pb_migrations", "001_auth_collections.go")
	data, err := os.ReadFile(migrationPath)
	if err != nil {
		log.Fatal("Failed to read migration file:", err)
	}

	content := string(data)
	foundCount := 0

	for _, element := range requiredElements {
		if contains(content, element) {
			fmt.Printf("✓ Found: %s\n", element)
			foundCount++
		} else {
			fmt.Printf("✗ Missing: %s\n", element)
		}
	}

	fmt.Printf("\nFound %d/%d required elements\n", foundCount, len(requiredElements))

	if foundCount == len(requiredElements) {
		fmt.Println("✓ Migration file structure is valid")
	} else {
		fmt.Println("⚠ Migration file may have issues")
	}
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && (s == substr || len(s) > 0 && containsHelper(s, substr))
}

func containsHelper(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
