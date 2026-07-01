import { readInvoices, upsertInvoice, type InvoiceInput } from "@/lib/invoice";

function invalid(input: Partial<InvoiceInput>) {
  return !input.customer || !input.phone || !input.number || !input.amount || !input.dueDate || !input.paymentLink;
}

export async function GET() {
  return Response.json(await readInvoices());
}

export async function POST(request: Request) {
  const input = (await request.json()) as InvoiceInput;
  if (invalid(input)) return Response.json({ error: "Missing required invoice fields" }, { status: 400 });
  return Response.json(await upsertInvoice(input));
}
