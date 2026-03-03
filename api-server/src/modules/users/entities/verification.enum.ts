export enum VerificationLevel {
  LEVEL_0 = 'level_0', // 僅郵箱驗證
  LEVEL_1 = 'level_1', // 基本資料驗證（姓名、手機）
  LEVEL_2 = 'level_2', // 身份驗證（身份證/統一編號）
  LEVEL_3 = 'level_3', // 文件驗證（文件上傳與審核）
}

export enum VerificationStatus {
  PENDING = 'pending', // 待驗證
  VERIFIED = 'verified', // 已驗證
  REJECTED = 'rejected', // 已拒絕
  EXPIRED = 'expired', // 已過期
}

export enum DocumentType {
  ID_CARD_FRONT = 'id_card_front', // 身份證正面
  ID_CARD_BACK = 'id_card_back', // 身份證反面
  BUSINESS_LICENSE = 'business_license', // 營業執照
  TAX_REGISTRATION = 'tax_registration', // 稅務登記證
  BANK_STATEMENT = 'bank_statement', // 銀行對帳單
  OTHER = 'other', // 其他文件
}

export enum ReviewStatus {
  PENDING = 'pending', // 待審核
  APPROVED = 'approved', // 已通過
  REJECTED = 'rejected', // 已拒絕
  NEEDS_REVISION = 'needs_revision', // 需要修改
}
