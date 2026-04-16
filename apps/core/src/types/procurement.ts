// ============================================================
// PROCUREMENT MODULE — TypeScript Types
// PBG ERP v2.0
// ============================================================

export type ProcurementType = 'goods' | 'services' | 'equipment' | 'works';

export type PRStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'in_tender'
  | 'awarded'
  | 'contracted'
  | 'partially_delivered'
  | 'delivered'
  | 'closed'
  | 'cancelled';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'delegated';

export type VendorStatus = 'active' | 'suspended' | 'blacklisted' | 'pending_prequalification';

export type DeliveryStatus = 'scheduled' | 'in_transit' | 'at_customs' | 'arrived' | 'inspected' | 'accepted' | 'rejected';

// -------------------------------------------------------
// APPROVAL WORKFLOW ENGINE
// -------------------------------------------------------

export interface ApprovalStep {
  stepId: string;
  order: number;
  approverRole: string;           // e.g. 'department_head'
  approverId?: string;            // specific user (if overridden)
  approverName?: string;
  status: ApprovalStatus;
  comment?: string;
  actionAt?: string;              // ISO timestamp
  delegatedTo?: string;           // userId if delegated
  slaHours: number;               // SLA in hours
  isParallel?: boolean;           // parallel vs sequential
}

export interface ApprovalWorkflowConfig {
  id: string;
  name: string;
  documentType: 'purchase_request' | 'contract' | 'payment' | 'act' | 'comparison_sheet' | 'vendor';
  thresholds: {
    maxAmount: number;            // -1 = catch-all (highest tier)
    steps: Omit<ApprovalStep, 'status' | 'actionAt' | 'comment'>[];
  }[];
}

// -------------------------------------------------------
// PURCHASE REQUEST (ЗАЯВКА НА ЗАКУПКУ)
// -------------------------------------------------------

export interface PRLineItem {
  id: string;
  lotId?: string;                 // populated after lot split
  itemCode?: string;              // внутренний код ТМЦ
  description: string;
  unit: string;                   // шт, м, кг, м³, маш/час...
  quantity: number;
  estimatedUnitPrice: number;     // UZS
  estimatedTotalPrice: number;    // quantity × unit price
  wbsCode?: string;               // привязка к WBS
  technicalSpec?: string;         // техническое описание / ГОСТ / ТУ
  isCriticalMaterial?: boolean;   // критичный материал (НАКС, сертификат)
}

export interface PurchaseRequest {
  id: string;
  prNumber: string;               // PR-2025-0001
  title: string;
  procurementType: ProcurementType;
  projectId: string;
  projectName: string;
  departmentId: string;
  departmentName: string;
  requesterId: string;
  requesterName: string;
  requiredDate: string;           // ISO date — когда нужно на объекте
  deliveryAddress: string;
  lineItems: PRLineItem[];
  estimatedTotal: number;         // сумма всех позиций (в базовой валюте, если нужно)
  currency?: 'UZS' | 'USD' | 'EUR'; // валюта будет указана при сборе КП
  justification: string;          // обоснование закупки
  technicalSpecs?: string;        // ссылка на техзадание / документ
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: PRStatus;
  approvalWorkflow: ApprovalStep[];
  currentApprovalStep: number;
  rejectionReason?: string;
  attachments: string[];          // Firebase Storage URLs
  lots: Lot[];                    // populated after split
  createdAt: string;
  updatedAt: string;
  // For services
  statementOfWork?: string;       // ТЗ на услуги
  completionDate?: string;        // ожидаемая дата завершения работ
}

// -------------------------------------------------------
// LOTS (ЛОТЫ)
// -------------------------------------------------------

export interface Lot {
  id: string;
  lotNumber: string;              // LOT-001
  prId: string;
  title: string;
  lineItems: PRLineItem[];
  lotAmount: number;
  currency: 'UZS' | 'USD' | 'EUR';
  status: 'formed' | 'rfq_sent' | 'proposals_received' | 'comparison_done' | 'awarded' | 'cancelled';
  rfqId?: string;
  comparisonSheetId?: string;
  awardedVendorId?: string;
  awardedVendorName?: string;
  purchaseOrderId?: string;
  createdAt: string;
}

// -------------------------------------------------------
// VENDOR / SUPPLIER (ВЕНДОР)
// -------------------------------------------------------

export interface VendorBankAccount {
  bankName: string;
  accountNumber: string;
  currency: 'UZS' | 'USD' | 'EUR';
  swift?: string;
  correspondentBank?: string;
}

export interface VendorScore {
  qualityScore: number;           // 0–100 (delivery quality)
  deliveryScore: number;          // 0–100 (on-time delivery)
  priceScore: number;             // 0–100 (price competitiveness)
  totalScore: number;             // weighted average
  totalOrders: number;
  onTimeDeliveries: number;
  ncrs: number;                   // Non-Conformance Reports
  lastUpdated: string;
}

export interface Vendor {
  id: string;
  legalName: string;
  tradeName?: string;
  inn: string;                    // ИНН / STIR
  registrationCountry: 'UZ' | 'RU' | 'KZ' | 'CN' | 'TR' | 'DE' | 'US' | string;
  isImporter: boolean;
  status: VendorStatus;
  categories: ProcurementType[];  // что поставляет
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  bankAccounts: VendorBankAccount[];
  prequalificationDocuments: string[]; // Firebase Storage URLs
  prequalificationExpiry?: string;     // ISO date
  score: VendorScore;
  isApproved: boolean;
  approvedBy?: string;
  approvalDate?: string;
  blacklistReason?: string;
  createdAt: string;
  updatedAt: string;
}

// -------------------------------------------------------
// RFQ (REQUEST FOR QUOTATION — ЗАПРОС КП)
// -------------------------------------------------------

export interface RFQVendorResponse {
  vendorId: string;
  vendorName: string;
  sentAt: string;
  viewedAt?: string;
  respondedAt?: string;
  declinedToQuote?: boolean;
  declineReason?: string;
  proposalId?: string;
}

export interface RFQ {
  id: string;
  rfqNumber: string;              // RFQ-2025-0001
  lotId: string;
  prId: string;
  projectId: string;
  title: string;
  description: string;
  submissionDeadline: string;     // ISO datetime
  deliveryDate: string;
  deliveryAddress: string;
  paymentTerms: string;           // 30 дней, аванс 30%...
  warranty?: string;
  technicalSpec?: string;         // ссылка на ТЗ
  vendorResponses: RFQVendorResponse[];
  status: 'draft' | 'sent' | 'open' | 'closed' | 'evaluated';
  createdBy: string;
  createdAt: string;
  closedAt?: string;
}

// -------------------------------------------------------
// COMMERCIAL PROPOSAL (КП — КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ)
// -------------------------------------------------------

export interface ProposalLineItem {
  lineItemId: string;             // links to PRLineItem
  description: string;
  unit: string;
  quantityOffered: number;
  unitPrice: number;
  totalPrice: number;
  currency: 'UZS' | 'USD' | 'EUR';
  origin?: string;                // страна происхождения
  brand?: string;
  partNumber?: string;
  deliveryWeeks?: number;
}

export interface CommercialProposal {
  id: string;
  rfqId: string;
  lotId: string;
  vendorId: string;
  vendorName: string;
  proposalNumber: string;         // вендорский номер КП
  submittedAt: string;
  validUntil: string;
  lineItems: ProposalLineItem[];
  totalAmount: number;
  currency: 'UZS' | 'USD' | 'EUR';
  paymentTerms: string;
  deliveryWeeks: number;
  warrantyMonths?: number;
  technicalCompliance: 'compliant' | 'partially_compliant' | 'non_compliant';
  technicalNotes?: string;
  attachments: string[];
  score?: {
    price: number;
    delivery: number;
    quality: number;
    total: number;
  };
}

// -------------------------------------------------------
// COMPARISON SHEET (СРАВНИТЕЛЬНАЯ ВЕДОМОСТЬ)
// -------------------------------------------------------

export interface ComparisonSheet {
  id: string;
  rfqId: string;
  lotId: string;
  prId: string;
  proposals: CommercialProposal[];
  recommendedVendorId: string;
  recommendedVendorName: string;
  recommendationJustification: string;
  savingsAmount: number;          // vs initial estimate
  savingsPercent: number;
  approvalWorkflow: ApprovalStep[];
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected';
  preparedBy: string;
  preparedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

// -------------------------------------------------------
// PURCHASE ORDER / CONTRACT (ЗАКАЗ / ДОГОВОР)
// -------------------------------------------------------

export interface PurchaseOrderMilestone {
  id: string;
  description: string;
  dueDate: string;
  amount: number;
  paymentAdvance: number;         // % аванса
  status: 'upcoming' | 'due' | 'paid' | 'overdue';
  invoiceId?: string;
  paymentId?: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;               // PO-2025-0001
  contractNumber?: string;        // № договора (после подписания)
  prId: string;
  lotId: string;
  comparisonSheetId?: string;
  projectId: string;
  projectName: string;
  vendorId: string;
  vendorName: string;
  procurementType: ProcurementType;
  lineItems: ProposalLineItem[];
  totalAmount: number;
  currency: 'UZS' | 'USD' | 'EUR';
  exchangeRate?: number;          // if != UZS
  paymentTerms: string;
  advancePercent: number;
  advanceAmount: number;
  retentionPercent?: number;
  deliveryAddress: string;
  deliveryDate: string;
  warrantyMonths?: number;
  milestones: PurchaseOrderMilestone[];
  approvalWorkflow: ApprovalStep[];
  status: 'draft' | 'pending_approval' | 'approved' | 'active' | 'partially_paid' | 'fully_paid' | 'closed' | 'terminated';
  // For services
  isService: boolean;
  statementOfWork?: string;
  completionDate?: string;
  // E-signature
  eSignatureStatus?: 'pending' | 'signed_by_vendor' | 'signed_by_pbg' | 'fully_signed';
  didoxDocumentId?: string;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
}

// -------------------------------------------------------
// DELIVERY (ПОСТАВКА)
// -------------------------------------------------------

export interface DeliveryItem {
  lineItemId: string;
  description: string;
  orderedQty: number;
  deliveredQty: number;
  unit: string;
  batchNumber?: string;           // партия
  heatNumber?: string;            // номер плавки (для труб/металла)
  certificateNumber?: string;     // сертификат качества
  expiryDate?: string;
}

export interface Delivery {
  id: string;
  deliveryNumber: string;         // DEL-2025-0001
  poId: string;
  vendorId: string;
  vendorName: string;
  projectId: string;
  warehouseId?: string;           // куда принимаем
  deliveryItems: DeliveryItem[];
  status: DeliveryStatus;
  shipmentDate?: string;
  eta?: string;                   // estimated arrival
  actualArrivalDate?: string;
  trackingNumber?: string;        // ж/д накладная, AWB, и т.д.
  transportCompany?: string;
  borderCrossing?: string;        // таможня (для импорта)
  gtdNumber?: string;             // ГТД номер
  inspectionDate?: string;
  inspectedBy?: string;
  acceptanceStatus?: 'accepted' | 'partially_accepted' | 'rejected';
  rejectionReason?: string;
  warehouseReceiptId?: string;    // ссылка на складскую приходную
  attachments: string[];
  createdAt: string;
  updatedAt: string;
}

// -------------------------------------------------------
// SERVICE ACT (АВР + Ф2 + Ф3 — для услуг)
// -------------------------------------------------------

export interface ServiceActItem {
  wbsCode: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface ServiceAct {
  id: string;
  actNumber: string;              // АВР-2025-0001
  poId: string;
  vendorId: string;
  vendorName: string;
  projectId: string;
  actType: 'avr' | 'f2' | 'f3' | 'f2_f3';
  period: string;                 // 'Март 2025'
  items: ServiceActItem[];
  totalAmount: number;
  retentionAmount?: number;
  netPayable: number;
  approvalWorkflow: ApprovalStep[];
  status: 'draft' | 'submitted' | 'pending_approval' | 'approved' | 'rejected' | 'paid';
  eSignatureStatus?: 'pending' | 'signed_by_vendor' | 'signed_by_pbg' | 'fully_signed';
  didoxDocumentId?: string;
  attachments: string[];
  submittedAt?: string;
  approvedAt?: string;
  paymentId?: string;
  createdAt: string;
  updatedAt: string;
}

// -------------------------------------------------------
// PROCUREMENT DASHBOARD KPIs
// -------------------------------------------------------

export interface ProcurementKPIs {
  activeRequests: number;
  pendingApprovals: number;
  openRFQs: number;
  overdueDeliveries: number;
  monthlySavingsUZS: number;
  savingsPercent: number;
  avgCycleTimeDays: number;       // PR → PO average
  totalSpendMTD: number;          // Month-to-date spend
}

// -------------------------------------------------------
// INVOICE / ЭСФ (stub for Treasury integration)
// -------------------------------------------------------

export interface InvoiceLineItem {
  lineItemId: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;            // ЭСФ номер
  poId: string;
  deliveryId?: string;              // for 3-Way Match
  vendorId: string;
  vendorName: string;
  projectId: string;
  lineItems: InvoiceLineItem[];
  totalAmount: number;
  currency: 'UZS' | 'USD' | 'EUR';
  invoiceDate: string;
  dueDate: string;
  status: 'draft' | 'received' | 'matched' | 'approved' | 'paid' | 'disputed';
  // 3-Way Match result
  matchStatus?: 'not_matched' | 'partial_match' | 'full_match' | 'mismatch';
  matchDetails?: {
    poMatch: boolean;
    deliveryMatch: boolean;
    priceVariance: number;
    quantityVariance: number;
  };
  paymentRequestId?: string;        // → Treasury module
  attachments: string[];
  createdAt: string;
  updatedAt: string;
}
