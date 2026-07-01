import { triggerCall } from "@/lib/bimpe";
import { addLog } from "@/lib/logs";
import { isReadyForCall, markInvoiceCalled, readInvoices, readSettings } from "@/lib/invoice";

export async function POST() {
  const settings = await readSettings();
  if (!settings.enabled) return Response.json({ message: "Scheduler is disabled.", called: 0 });

  const due = (await readInvoices()).filter((invoice) => isReadyForCall(invoice, settings));
  let called = 0;

  for (const invoice of due) {
    const result = await triggerCall(invoice);
    await addLog({
      customer: invoice.customer,
      call_started: result.ok,
      call_ended: false,
      sms_sent: false,
      whatsapp_sent: false,
      conversation_summary: result.summary
    });
    if (result.ok) {
      called += 1;
      await markInvoiceCalled(invoice.id);
    }
  }

  return Response.json({ message: `Scheduler checked ${due.length} overdue invoice(s), started ${called} call(s).`, called });
}
