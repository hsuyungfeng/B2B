import type { ButtonProps } from 'antd';
import { Button } from 'antd';
import { useAuth } from '../context/AuthContext';

interface PermissionButtonProps extends ButtonProps {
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
   * 當權限不足時顯示的提示訊息
   */
  permissionDeniedMessage?: string;
  
  /**
   * 權限不足時是否隱藏按鈕
   * true: 隱藏, false: 顯示但禁用
   */
  hideWhenDenied?: boolean;
}

/**
 * 權限控制按鈕元件
 * 根據用戶角色和權限控制按鈕的可見性和可用性
 */
export default function PermissionButton({
  allowedRoles,
  requiredPermissions,
  permissionDeniedMessage = '權限不足',
  hideWhenDenied = false,
  onClick,
  disabled,
  children,
  ...props
}: PermissionButtonProps) {
  const { user } = useAuth();
  
  // 檢查角色權限
  const hasRolePermission = !allowedRoles || allowedRoles.length === 0 || 
    (user && allowedRoles.includes(user.role));
  
  // 檢查權限標籤 (TODO: 未來可擴展權限系統)
  const hasPermission = !requiredPermissions || requiredPermissions.length === 0;
  
  const hasAccess = hasRolePermission && hasPermission;
  
  // 如果沒有權限且設定為隱藏，則不渲染按鈕
  if (!hasAccess && hideWhenDenied) {
    return null;
  }
  
  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!hasAccess) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onClick?.(e);
  };
  
  const tooltipProps = !hasAccess ? {
    title: permissionDeniedMessage,
  } : {};
  
  return (
    <Button
      {...props}
      {...tooltipProps}
      disabled={disabled || !hasAccess}
      onClick={handleClick}
    >
      {children}
    </Button>
  );
}