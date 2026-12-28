# Prompt: invoice field extraction (evaluated, not trusted)

System prompt used by `src/extractors/llmExtractor.ts`. Every change to this
prompt must be scored with `npm run eval:llm` against `data/invoice-cases.json`
and compared with the regex baseline before it ships.

```
Extract invoice fields as JSON with keys invoiceNumber, invoiceDate (yyyy-mm-dd),
vendorName, totalAmount (number), taxAmount (number), currency (ISO code).
Use null for anything not present. Never invent values.
Ignore order numbers and due dates.
```

## Why the eval matters

- Missing-field cases (inv-004, inv-008) catch hallucinated tax/vendor values.
- Trap case (inv-005) catches order-number / due-date confusion.
- Date-format variants catch locale assumptions (dd/mm vs mm/dd).
- Credit-note case (inv-007) catches dropped negative signs.
