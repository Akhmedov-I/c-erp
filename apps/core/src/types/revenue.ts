export type ContractType = 'EPC' | 'SUPPLY' | 'SERVICE';
export type ContractStatus = 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED' | 'SUSPENDED';

export interface ClientContract {
  id: string;
  projectId: string; // Link to projects module
  clientId: string;  // Customer/Client ID
  title: string;
  type: ContractType;
  status: ContractStatus;
  
  // Financials
  totalValue: number;
  currency: 'UZS' | 'USD' | 'EUR';
  advancePercentage: number;
  retentionPercentage: number; // e.g. 5% held until warranty ends
  
  // Dates
  startDate: string;
  endDate: string;
  actualEndDate?: string;
  
  // Progress
  recognizedRevenue?: number;
  invoicedAmount?: number;
  paidAmount?: number;

  createdAt: string;
  updatedAt: string;
}

export type ActStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED_BY_CLIENT' | 'REJECTED' | 'INVOICED' | 'PAID';

export interface ActOfWork {
  id: string;
  contractId: string;
  periodStart: string;
  periodEnd: string;
  
  actNumber: string; // e.g., "Ф2-001"
  status: ActStatus;
  
  // Amounts
  grossAmount: number; // Value of work done this period
  advanceDeduction: number;
  retentionDeduction: number;
  netAmount: number; // Amount to be billed
  
  // Documents
  attachmentUrls?: string[];
  clientSignatureDate?: string;

  createdAt: string;
  updatedAt: string;
}

export type MilestoneStatus = 'PENDING' | 'ACHIEVED' | 'INVOICED' | 'PAID';

export interface BillingMilestone {
  id: string;
  contractId: string;
  title: string;
  description?: string;
  
  expectedDate: string;
  amountPercentage: number;
  amountValue: number;
  
  status: MilestoneStatus;
  achievedDate?: string;
}
