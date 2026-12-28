/** Fields an invoice-extraction system (LLM or otherwise) must return. */
export interface InvoiceFields {
  invoiceNumber: string | null;
  invoiceDate: string | null; // ISO yyyy-mm-dd
  vendorName: string | null;
  totalAmount: number | null;
  taxAmount: number | null;
  currency: string | null;
}

export interface EvalCase {
  id: string;
  /** Raw document text fed to the extractor (OCR output in production). */
  input: string;
  expected: InvoiceFields;
  /** Why this case exists: format variant, edge case, trap, etc. */
  note: string;
}

export type Extractor = (input: string) => Promise<InvoiceFields> | InvoiceFields;

export interface FieldScore {
  field: keyof InvoiceFields;
  correct: number;
  total: number;
  accuracy: number;
}

export interface EvalReport {
  cases: number;
  exactMatchCases: number;
  exactMatchRate: number;
  fieldScores: FieldScore[];
  failures: Array<{
    caseId: string;
    field: keyof InvoiceFields;
    expected: unknown;
    actual: unknown;
  }>;
}
