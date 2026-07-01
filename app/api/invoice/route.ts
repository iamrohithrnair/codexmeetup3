import { getInvoice } from "@/lib/invoice";

export async function GET() {
  return Response.json(await getInvoice());
}
