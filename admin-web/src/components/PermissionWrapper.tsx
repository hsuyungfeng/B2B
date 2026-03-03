import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

interface PermissionWrapperProps {
  /**
   * 允許的角色列表
   * 如果為空或 undefined，表示所有角色都可見
   */
  allowedRoles?: string[];
  
  /**
   * 需要的權限標籤
   * 例如：['b2b:create', 'b2b:update']
   */
  requiredPermissions?: string[];
  
  /**
   * 權限不足時顯示的替代內容
   */
  fallback?: ReactNode;
  
  /**
   * 權限不足時是否隱藏內容
   * true: 隱藏, false: 顯示 fallback
   */
  hideWhenDenied?: boolean;
  
  /**
   * 子元件
   */
  children: ReactNode;
}

/**
 * 權限包裝元件
 * 根據用戶角色和權限控制子元件的可見性
 */
export default function PermissionWrapper({
  allowedRoles,
  requiredPermissions,
  fallback = null,
  hideWhenDenied = false,
  children,
}: PermissionWrapperProps) {
  const { user } = useAuth();
  
  // 檢查角色權限
  const hasRolePermission = !allowedRoles || allowedRoles.length === 0 || 
    (user && allowedRoles.includes(user.role));
  
  // 檢查權限標籤 (TODO: 未來可擴展權限系統)
  const hasPermission = !requiredPermissions || requiredPermissions.length === 0;
  
  const hasAccess = hasRolePermission && hasPermission;
  
  // 如果有權限，顯示子元件
  if (hasAccess) {
    return <>{children}</>;
  }
  
  // 如果沒有權限且設定為隱藏，則不渲染任何內容
  if (hideWhenDenied) {
    return null;
  }
  
  // 顯示替代內容
  return <>{fallback}</>;
}