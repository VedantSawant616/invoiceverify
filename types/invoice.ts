// Invoice line item structure
export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

// Extracted invoice data from AI
export interface InvoiceData {
  invoiceNumber: string;
  date: string;
  vendorName: string;
  lineItems: InvoiceLineItem[];
  totalAmount: number;
}

// Excel row structure
export interface ExcelRow {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

// Discrepancy types
export type DiscrepancyType = 
  | 'missing' 
  | 'extra' 
  | 'amount_mismatch' 
  | 'quantity_mismatch' 
  | 'description_mismatch';

// Individual discrepancy record
export interface Discrepancy {
  rowIndex: number;
  type: DiscrepancyType;
  field: string;
  invoiceValue: any;
  excelValue: any;
  message: string;
}

// Complete reconciliation result
export interface ReconciliationResult {
  matched: boolean;
  discrepancies: Discrepancy[];
  summary: {
    totalInvoiceItems: number;
    totalExcelItems: number;
    totalDiscrepancies: number;
  };
}
