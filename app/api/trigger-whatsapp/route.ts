import { triggerWhatsApp } from "@/lib/bimpe";
import { getInvoice } from "@/lib/invoice";
import { addLog } from "@/lib/logs";

export async function POST(request: Request) {
  const { invoiceId } = await request.json().catch(() => ({ invoiceId: undefined }));
  const invoice = await getInvoice(invoiceId);
  try {
    const result = await triggerWhatsApp(invoice);
    await addLog({
      customer: invoice.customer,
      call_started: false,
      call_ended: false,
      sms_sent: false,
      whatsapp_sent: result.ok,
      conversation_summary: result.summary
    });
    return Response.json({ message: result.summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : "WhatsApp trigger failed";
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
