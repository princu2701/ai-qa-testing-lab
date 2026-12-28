import type { InvoiceFields } from '../eval/types';

/**
 * LLM extractor against any OpenAI-compatible chat endpoint.
 * Configure with LLM_API_KEY, LLM_BASE_URL, LLM_MODEL.
 * Deliberately NOT used in CI: eval runs must be deterministic and free.
 * Run it manually against the same dataset and compare with the baseline:
 *   LLM_API_KEY=... npm run eval:llm
 */
export async function llmExtractor(input: string): Promise<InvoiceFields> {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    throw new Error('LLM_API_KEY is not set. The LLM extractor is opt-in; CI uses the regex baseline.');
  }
  const baseUrl = process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1';
  const model = process.env.LLM_MODEL ?? 'gpt-4o-mini';

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Extract invoice fields as JSON with keys invoiceNumber, invoiceDate (yyyy-mm-dd), ' +
            'vendorName, totalAmount (number), taxAmount (number), currency (ISO code). ' +
            'Use null for anything not present. Never invent values. ' +
            'Ignore order numbers and due dates.',
        },
        { role: 'user', content: input },
      ],
    }),
  });

  if (!res.ok) throw new Error(`LLM request failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as {
    choices: Array<{ message: { content: string } }>;
  };
  const parsed = JSON.parse(data.choices[0].message.content) as Partial<InvoiceFields>;
  return {
    invoiceNumber: parsed.invoiceNumber ?? null,
    invoiceDate: parsed.invoiceDate ?? null,
    vendorName: parsed.vendorName ?? null,
    totalAmount: parsed.totalAmount ?? null,
    taxAmount: parsed.taxAmount ?? null,
    currency: parsed.currency ?? null,
  };
}
