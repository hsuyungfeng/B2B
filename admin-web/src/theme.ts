import type { ThemeConfig } from 'antd';

export const theme: ThemeConfig = {
  token: {
    colorPrimary: '#8b5cf6',
    colorPrimaryHover: '#7c3aed',
    colorPrimaryActive: '#6d28d9',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    colorInfo: '#3b82f6',
    colorBgBase: '#f8fafc',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBgLayout: '#f8fafc',
    colorTextBase: '#1e293b',
    colorTextSecondary: '#64748b',
    colorTextTertiary: '#94a3b8',
    colorBorder: '#e2e8f0',
    colorBorderSecondary: '#cbd5e1',
    borderRadius: 12,
    fontFamily: '"Noto Sans TC", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: 14,
    wireframe: false,
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
    boxShadowSecondary: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  },
  components: {
    Layout: {
      siderBg: 'transparent',
      headerBg: 'transparent',
      bodyBg: 'transparent',
      headerHeight: 72,
      headerPadding: '0 24px',
    },
    Menu: {
      darkItemBg: 'transparent',
      darkItemSelectedBg: 'rgba(139, 92, 246, 0.15)',
      darkItemHoverBg: 'rgba(139, 92, 246, 0.08)',
      darkItemColor: '#94a3b8',
      darkItemSelectedColor: '#c4b5fd',
      itemMarginInline: 12,
      itemBorderRadius: 8,
      itemMarginBlock: 4,
    },
    Card: {
      borderRadiusLG: 16,
      paddingLG: 24,
      boxShadowTertiary: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
      colorBorderSecondary: '#e2e8f0',
    },
    Button: {
      borderRadius: 8,
      controlHeight: 40,
      paddingContentHorizontal: 20,
      defaultShadow: '0 2px 0 rgba(0, 0, 0, 0.02)',
      primaryShadow: '0 2px 0 rgba(139, 92, 246, 0.1)',
    },
    Input: {
      borderRadius: 8,
      controlHeight: 40,
      colorBorder: '#e2e8f0',
      hoverBorderColor: '#8b5cf6',
      activeBorderColor: '#7c3aed',
    },
    Table: {
      borderRadius: 12,
      headerBg: '#f8fafc',
      headerColor: '#475569',
      headerSplitColor: '#e2e8f0',
      rowHoverBg: '#f1f5f9',
      borderColor: '#e2e8f0',
    },
    Tag: {
      borderRadiusSM: 6,
      defaultBg: '#f1f5f9',
      defaultColor: '#64748b',
    },
    Modal: {
      borderRadiusLG: 16,
      contentBg: '#ffffff',
      headerBg: '#ffffff',
      titleColor: '#1e293b',
    },
    Dropdown: {
      borderRadiusLG: 12,
      controlItemBgHover: '#f1f5f9',
    },
    Select: {
      borderRadius: 8,
      controlHeight: 40,
    },
  },
};

export const colors = {
  primary: '#8b5cf6',
  primaryHover: '#7c3aed',
  primaryLight: '#a78bfa',
  primaryBg: 'rgba(139, 92, 246, 0.15)',
  
  success: '#10b981',
  successLight: 'rgba(16, 185, 129, 0.15)',
  
  warning: '#f59e0b',
  warningLight: 'rgba(245, 158, 11, 0.15)',
  
  error: '#ef4444',
  errorLight: 'rgba(239, 68, 68, 0.15)',
  
  info: '#3b82f6',
  infoLight: 'rgba(59, 130, 246, 0.15)',
  
  // 背景顏色 - 淺色主題
  sidebar: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
  header: 'rgba(255, 255, 255, 0.85)',
  content: '#f8fafc',
  card: '#ffffff',
  cardElevated: '#ffffff',
  
  // 文字顏色 - 淺色主題
  text: {
    primary: '#1e293b',
    secondary: '#64748b',
    muted: '#94a3b8',
    inverse: '#ffffff',
  },
  
  // 邊框顏色 - 淺色主題
  border: '#e2e8f0',
  borderLight: '#cbd5e1',
  borderHover: '#8b5cf6',
  
  // 漸變顏色
  gradients: {
    primary: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    success: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
    warning: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
    error: 'linear-gradient(135deg, #ef4444 0%, #f87171 100%)',
    info: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)',
    dark: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
    glass: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
  },
};

export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  glass: '0 8px 32px rgba(0, 0, 0, 0.12)',
  glow: '0 0 20px rgba(139, 92, 246, 0.3)',
};

export const animations = {
  fadeIn: `
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  `,
  fadeInUp: `
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `,
  slideInRight: `
    @keyframes slideInRight {
      from {
        opacity: 0;
        transform: translateX(-20px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
  `,
  pulse: `
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `,
  float: `
    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-10px); }
    }
  `,
  shimmer: `
    @keyframes shimmer {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(100%); }
    }
  `,
};
