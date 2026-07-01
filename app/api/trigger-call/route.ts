import { triggerCall } from "@/lib/bimpe";
import { getInvoice, markInvoiceCalled } from "@/lib/invoice";
import { addLog } from "@/lib/logs";

export async function POST(request: Request) {
  const { invoiceId } = await request.json().catch(() => ({ invoiceId: undefined }));
  const invoice = await getInvoice(invoiceId);
  try {
    const result = await triggerCall(invoice);
    await addLog({
      customer: invoice.customer,
      call_started: result.ok,
      call_ended: false,
      sms_sent: false,
      whatsapp_sent: false,
      conversation_summary: result.summary
    });
    if (result.ok) await markInvoiceCalled(invoice.id);
    return Response.json({ message: result.summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Call trigger failed";
    await addLog({
      customer: invoice.customer,
      call_started: false,
      call_ended: false,
      sms_sent: false,
      whatsapp_sent: false,
      conversation_summary: message
    });
    return Response.json({ error: message }, { status: 500 });
  }
}
