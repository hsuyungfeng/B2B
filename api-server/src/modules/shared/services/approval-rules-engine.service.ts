import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities';
import { B2bRelationshipRequest } from '../../b2b/entities/b2b-relationship-request.entity';

export interface ApprovalRule {
  id: string;
  name: string;
  description?: string;
  condition: ApprovalCondition;
  action: ApprovalAction;
  priority: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type ApprovalCondition = {
  type: 'distance' | 'rating' | 'order_count' | 'revenue' | 'custom';
  operator: 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq' | 'in' | 'not_in';
  value: any;
  field?: string;
};

export type ApprovalAction =
  | 'auto_approve'
  | 'auto_reject'
  | 'require_manual'
  | 'escalate';

export interface ApprovalResult {
  action: ApprovalAction;
  ruleId?: string;
  ruleName?: string;
  reason?: string;
  requiresManualReview: boolean;
}

export interface ApprovalHistory {
  id: string;
  requestId: string;
  ruleId?: string;
  action: ApprovalAction;
  reason?: string;
  reviewedBy?: string;
  reviewedAt: Date;
  createdAt: Date;
}

export interface RequestData {
  supplier: User;
  leader: User;
  distanceKm: number | null;
  request?: B2bRelationshipRequest;
  [key: string]: any;
}

@Injectable()
export class ApprovalRulesEngine {
  private readonly logger = new Logger(ApprovalRulesEngine.name);
  private defaultRules: ApprovalRule[] = [
    {
      id: 'rule-001',
      name: '距離小於3公里自動批准',
      description: '距離小於3公里的關係申請自動批准',
      condition: {
        type: 'distance',
        operator: 'lt',
        value: 3,
      },
      action: 'auto_approve',
      priority: 1,
      enabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'rule-002',
      name: '距離大於10公里自動拒絕',
      description: '距離大於10公里的關係申請自動拒絕',
      condition: {
        type: 'distance',
        operator: 'gt',
        value: 10,
      },
      action: 'auto_reject',
      priority: 2,
      enabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'rule-003',
      name: '高評分團購主自動批准',
      description: '評分4.5以上的團購主申請自動批准',
      condition: {
        type: 'rating',
        operator: 'gte',
        value: 4.5,
      },
      action: 'auto_approve',
      priority: 3,
      enabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'rule-004',
      name: '高交易額供應商自動批准',
      description: '月交易額超過10萬的供應商申請自動批准',
      condition: {
        type: 'revenue',
        operator: 'gte',
        value: 100000,
      },
      action: 'auto_approve',
      priority: 4,
      enabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(B2bRelationshipRequest)
    private relationshipRequestRepository: Repository<B2bRelationshipRequest>,
  ) {}

  /**
   * 檢查是否需要審核
   * @param supplierId 供應商ID
   * @param leaderId 團購主ID
   * @param relationshipType 關係類型
   * @returns 是否需要審核
   */
  async requiresApproval(
    supplierId: string,
    leaderId: string,
  ): Promise<boolean> {
    try {
      // 檢查是否有啟用的自動批准規則
      const autoApproveRules = this.defaultRules.filter(
        (rule) => rule.enabled && rule.action === 'auto_approve',
      );

      if (autoApproveRules.length === 0) {
        return true; // 沒有自動批准規則，需要審核
      }

      // 獲取用戶資訊
      const [supplier, leader] = await Promise.all([
        this.userRepository.findOne({
          where: { id: supplierId },
          relations: ['supplierProfile'],
        }),
        this.userRepository.findOne({
          where: { id: leaderId },
          relations: ['leaderProfile'],
        }),
      ]);

      if (!supplier || !leader) {
        return true; // 用戶不存在，需要審核
      }

      // 應用規則檢查
      const result = await this.applyRulesToRequest({
        supplier,
        leader,
        distanceKm: null, // 距離會在後續計算
      });

      return result.requiresManualReview;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`檢查審核需求失敗: ${errorMessage}`, errorStack);
      return true; // 出錯時需要審核
    }
  }

  /**
   * 應用審核規則
   * @param request 關係申請
   * @param customRules 自訂規則 (可選)
   * @returns 審核結果
   */
  async applyApprovalRules(
    request: B2bRelationshipRequest,
    customRules?: ApprovalRule[],
  ): Promise<ApprovalResult> {
    try {
      const [supplier, leader] = await Promise.all([
        this.userRepository.findOne({
          where: { id: request.supplierId },
          relations: ['supplierProfile'],
        }),
        this.userRepository.findOne({
          where: { id: request.leaderId },
          relations: ['leaderProfile'],
        }),
      ]);

      if (!supplier || !leader) {
        return {
          action: 'require_manual',
          requiresManualReview: true,
          reason: '用戶不存在',
        };
      }

      const requestData: RequestData = {
        supplier,
        leader,
        distanceKm: request.distanceKm,
        request,
      };

      // 使用自訂規則或預設規則
      const rules = customRules || this.defaultRules;
      const enabledRules = rules.filter((rule) => rule.enabled);

      // 按優先級排序
      enabledRules.sort((a, b) => a.priority - b.priority);

      // 應用規則
      for (const rule of enabledRules) {
        const matches = await this.checkCondition(rule.condition, requestData);

        if (matches) {
          return {
            action: rule.action,
            ruleId: rule.id,
            ruleName: rule.name,
            reason: `符合規則: ${rule.name}`,
            requiresManualReview:
              rule.action === 'require_manual' || rule.action === 'escalate',
          };
        }
      }

      // 沒有匹配的規則，需要手動審核
      return {
        action: 'require_manual',
        requiresManualReview: true,
        reason: '未匹配任何自動規則',
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`應用審核規則失敗: ${errorMessage}`, errorStack);
      return {
        action: 'require_manual',
        requiresManualReview: true,
        reason: `規則引擎錯誤: ${errorMessage}`,
      };
    }
  }

  /**
   * 自動審核檢查
   * @param request 關係申請
   * @returns 自動審核結果
   */
  async checkAutoApproval(
    request: B2bRelationshipRequest,
  ): Promise<{ autoApprove: boolean; autoReject: boolean; reason?: string }> {
    try {
      const result = await this.applyApprovalRules(request);

      return {
        autoApprove: result.action === 'auto_approve',
        autoReject: result.action === 'auto_reject',
        reason: result.reason,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`檢查自動審核失敗: ${errorMessage}`, errorStack);
      return {
        autoApprove: false,
        autoReject: false,
        reason: `檢查失敗: ${errorMessage}`,
      };
    }
  }

  /**
   * 獲取審核歷史
   * @param relationshipId 關係ID
   * @returns 審核歷史列表
   */
  async getApprovalHistory(relationshipId: string): Promise<ApprovalHistory[]> {
    try {
      // 這裡可以從數據庫獲取實際的審核歷史
      // 目前返回模擬數據
      return [
        {
          id: 'history-001',
          requestId: relationshipId,
          ruleId: 'rule-001',
          action: 'auto_approve',
          reason: '距離小於3公里，符合自動批准規則',
          reviewedBy: 'system',
          reviewedAt: new Date(),
          createdAt: new Date(),
        },
      ];
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`獲取審核歷史失敗: ${errorMessage}`, errorStack);
      return [];
    }
  }

  /**
   * 獲取所有規則
   * @param enabledOnly 只返回啟用的規則
   * @returns 規則列表
   */
  getRules(enabledOnly: boolean = false): ApprovalRule[] {
    if (enabledOnly) {
      return this.defaultRules.filter((rule) => rule.enabled);
    }
    return this.defaultRules;
  }

  /**
   * 更新規則
   * @param ruleId 規則ID
   * @param updates 更新內容
   * @returns 更新後的規則
   */
  updateRule(
    ruleId: string,
    updates: Partial<ApprovalRule>,
  ): ApprovalRule | null {
    const ruleIndex = this.defaultRules.findIndex((rule) => rule.id === ruleId);

    if (ruleIndex === -1) {
      return null;
    }

    this.defaultRules[ruleIndex] = {
      ...this.defaultRules[ruleIndex],
      ...updates,
      updatedAt: new Date(),
    };

    return this.defaultRules[ruleIndex];
  }

  /**
   * 添加新規則
   * @param rule 新規則
   * @returns 添加的規則
   */
  addRule(
    rule: Omit<ApprovalRule, 'id' | 'createdAt' | 'updatedAt'>,
  ): ApprovalRule {
    const newRule: ApprovalRule = {
      ...rule,
      id: `rule-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.defaultRules.push(newRule);
    return newRule;
  }

  /**
   * 檢查條件是否匹配
   * @param condition 條件
   * @param data 數據
   * @returns 是否匹配
   */
  private async checkCondition(
    condition: ApprovalCondition,
    data: RequestData,
  ): Promise<boolean> {
    try {
      let value: any;

      switch (condition.type) {
        case 'distance':
          value = data.distanceKm;
          break;
        case 'rating':
          value = data.leader?.leaderProfile?.rating || 0;
          break;
        case 'order_count':
          // 這裡可以從訂單系統獲取數據
          value = 0;
          break;
        case 'revenue':
          // 這裡可以從財務系統獲取數據
          value = 0;
          break;
        case 'custom':
          value = condition.field ? data[condition.field] : null;
          break;
        default:
          return false;
      }

      if (value === null || value === undefined) {
        return false;
      }

      return this.compareValues(value, condition.operator, condition.value);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`檢查條件失敗: ${errorMessage}`, errorStack);
      return false;
    }
  }

  /**
   * 比較值
   * @param value 實際值
   * @param operator 運算符
   * @param target 目標值
   * @returns 比較結果
   */
  private compareValues(value: any, operator: string, target: any): boolean {
    switch (operator) {
      case 'lt':
        return value < target;
      case 'lte':
        return value <= target;
      case 'gt':
        return value > target;
      case 'gte':
        return value >= target;
      case 'eq':
        return value === target;
      case 'neq':
        return value !== target;
      case 'in':
        return Array.isArray(target) && target.includes(value);
      case 'not_in':
        return Array.isArray(target) && !target.includes(value);
      default:
        return false;
    }
  }

  /**
   * 應用規則到請求
   * @param requestData 請求數據
   * @returns 審核結果
   */
  private async applyRulesToRequest(
    requestData: RequestData,
  ): Promise<ApprovalResult> {
    // 這裡可以實現更複雜的規則應用邏輯
    return {
      action: 'require_manual',
      requiresManualReview: true,
      reason: '預設需要手動審核',
    };
  }

  /**
   * 驗證規則是否有效
   * @param rule 規則
   * @returns 驗證結果
   */
  validateRule(rule: ApprovalRule): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!rule.name || rule.name.trim().length === 0) {
      errors.push('規則名稱不能為空');
    }

    if (!rule.condition) {
      errors.push('條件不能為空');
    }

    if (!rule.action) {
      errors.push('動作不能為空');
    }

    if (rule.priority < 0) {
      errors.push('優先級必須大於等於0');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 導出規則配置
   * @returns 規則配置JSON
   */
  exportRules(): string {
    return JSON.stringify(this.defaultRules, null, 2);
  }

  /**
   * 導入規則配置
   * @param rulesJson 規則配置JSON
   * @returns 導入結果
   */
  importRules(rulesJson: string): {
    success: boolean;
    count: number;
    errors: string[];
  } {
    try {
      const rules = JSON.parse(rulesJson);

      if (!Array.isArray(rules)) {
        return {
          success: false,
          count: 0,
          errors: ['規則配置必須是數組'],
        };
      }

      const errors: string[] = [];
      let validCount = 0;

      for (const rule of rules) {
        const validation = this.validateRule(rule as ApprovalRule);
        if (validation.valid) {
          const ruleObj = rule as ApprovalRule;
          this.defaultRules.push({
            ...ruleObj,
            id: ruleObj.id || `rule-${Date.now()}-${Math.random()}`,
            createdAt: ruleObj.createdAt || new Date(),
            updatedAt: new Date(),
          });
          validCount++;
        } else {
          errors.push(...validation.errors);
        }
      }

      return {
        success: errors.length === 0,
        count: validCount,
        errors,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      return {
        success: false,
        count: 0,
        errors: [`JSON解析失敗: ${errorMessage}`],
      };
    }
  }
}
