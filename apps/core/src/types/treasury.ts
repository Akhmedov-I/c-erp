// ============================================================
// TREASURY MODULE — TypeScript Types
// PBG ERP v2.0
// ============================================================

export type PaymentRequestStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'scheduled'
  | 'paid'
  | 'cancelled';

export type PaymentType =
  | 'advance'        // Аванс поставщику
  | 'milestone'      // Оплата по этапу
  | 'final'          // Финальная оплата
  | 'salary'         // Зарплата
  | 'tax'            // Налоговые платежи
  | 'overhead'       // Накладные расходы
  | 'refund';        // Возврат

export type AccountType = 'main' | 'project' | 'payroll' | 'vat' | 'reserve';

export interface BankAccount {
  id: string;
  name: string;               // "Основной счёт UZS — Asaka Bank"
  bankName: string;
  currency: 'UZS' | 'USD' | 'EUR';
  accountNumber: string;
  balance: number;
  reserved: number;           // Зарезервировано под запланированные платежи
  accountType: AccountType;
  projectId?: string;
  isActive: boolean;
}

export interface PaymentRequest {
  id: string;
  prqNumber: string;          // PRQ-2025-0001
  title: string;
  paymentType: PaymentType;

  // Linked documents
  linkedPOId?: string;
  linkedPONumber?: string;
  linkedContractId?: string;
  linkedActId?: string;
  prId?: string;              // Source procurement PR

  // Payee
  vendorId?: string;
  vendorName: string;
  bankDetails: {
    bankName: string;
    accountNumber: string;
    mfo?: string;             // Bank routing code (UZ)
    tin?: string;             // ИНН получателя
  };

  // Amounts
  currency: 'UZS' | 'USD' | 'EUR';
  amount: number;
  exchangeRate?: number;      // If converting to UZS base
  amountUZS?: number;
  vatAmount?: number;
  vatRate?: number;           // 12% standard in Uzbekistan

  // Source account
  fromAccountId: string;
  fromAccountName: string;

  projectId: string;
  projectName: string;
  costCode?: string;          // WBS cost code

  paymentDate: string;        // Scheduled payment date (ISO)
  notes?: string;
  purpose: string;            // Payment purpose / назначение платежа

  // Workflow
  status: PaymentRequestStatus;
  approvalWorkflow: import('@/types/procurement').ApprovalStep[];
  currentApprovalStep: number;

  // Attachments
  invoiceUrl?: string;
  actUrl?: string;
  attachments: string[];

  requesterId: string;
  requesterName: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
}

// ─── Cash Position ─────────────────────────────────────────
export interface CashPosition {
  date: string;             // ISO date
  openingBalance: number;   // In UZS
  receipts: number;
  payments: number;
  closingBalance: number;
  currency: 'UZS';
}

// ─── Cash Flow Forecast ────────────────────────────────────
export interface CashFlowForecast {
  id: string;
  period: string;           // "2025-04" (year-month)
  projectedInflows: number;
  projectedOutflows: {
    procurement: number;
    salaries: number;
    taxes: number;
    overhead: number;
    other: number;
  };
  projectedNetFlow: number;
  actualInflows?: number;
  actualOutflows?: number;
  actualNetFlow?: number;
}

// ─── Treasury KPIs ─────────────────────────────────────────
export interface TreasuryKPIs {
  totalCashUZS: number;
  totalCashUSD: number;
  pendingPayments: number;
  pendingAmountUZS: number;
  overduePayments: number;
  scheduledThisWeek: number;
  scheduledAmountWeek: number;
  burnRateMonthly: number;   // Avg monthly spend
  runwayMonths: number;      // Total cash / burn rate
}
