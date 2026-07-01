import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { extractInvoice } from "@/lib/extract";

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("invoice");
  if (!(file instanceof File)) return Response.json({ error: "Upload an invoice file" }, { status: 400 });

  const ext = path.extname(file.name) || ".pdf";
  const tmp = path.join(os.tmpdir(), `follow-up-${crypto.randomUUID()}${ext}`);
  await fs.writeFile(tmp, Buffer.from(await file.arrayBuffer()));

  try {
    return Response.json(await extractInvoice(tmp));
  } finally {
    await fs.rm(tmp, { force: true });
  }
}
