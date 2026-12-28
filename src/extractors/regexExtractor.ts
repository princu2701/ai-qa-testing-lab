import type { InvoiceFields } from '../eval/types';

/**
 * Deterministic baseline extractor. Its job is to set the bar an LLM
 * extractor must beat on the eval dataset — if the model cannot beat
 * regex on labelled cases, the prompt/model is not ready to ship.
 */
export function regexExtractor(input: string): InvoiceFields {
  const text = input.replace(/\r/g, '');

  const invoiceNumber =
    text.match(/(?:Invoice\s*(?:No|Number|#)|Credit Note No)\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\-/]*)/i)?.[1] ?? null;

  const vendorName =
    text.match(/(?:Vendor|Bill from|From)\s*:\s*(.+)/i)?.[1]?.trim() ?? null;

  const currency = /₹|Rs\.?|INR/i.test(text)
    ? 'INR'
    : /\$|USD/i.test(text)
      ? 'USD'
      : /EUR|€/i.test(text)
        ? 'EUR'
        : null;

  const amount = (pattern: RegExp): number | null => {
    const raw = text.match(pattern)?.[1];
    if (!raw) return null;
    const value = Number(raw.replace(/,/g, ''));
    return Number.isNaN(value) ? null : value;
  };

  const totalAmount = amount(
    /\b(?:Grand Total|Total Payable|Amount Due|Total Amount|Total)\s*:\s*(?:INR|USD|EUR|Rs\.?|₹|\$|€)?\s*(-?[\d,]+\.\d{2})/i,
  );
  const taxAmount = amount(
    /(?:GST(?:\s*\([^)]*\))?|CGST\+SGST|VAT|Tax)\s*:\s*(?:INR|USD|EUR|Rs\.?|₹|\$|€)?\s*(-?[\d,]+\.\d{2})/i,
  );

  return {
    invoiceNumber,
    invoiceDate: parseDate(text),
    vendorName,
    totalAmount,
    taxAmount,
    currency,
  };
}

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function parseDate(text: string): string | null {
  // Prefer the invoice/issued/dated line; ignore due dates.
  const line =
    text.match(/(?:Invoice Date|Issued|Dated|Date)\s*:\s*([^\n]+)/i)?.[1]?.trim() ?? text;

  let m = line.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;

  m = line.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;

  m = line.match(/(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  if (m) return `${m[3]}-${MONTHS[m[2].toLowerCase()]}-${m[1].padStart(2, '0')}`;

  m = line.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (m) return `${m[3]}-${MONTHS[m[2].slice(0, 3).toLowerCase()]}-${m[1].padStart(2, '0')}`;

  return null;
}
