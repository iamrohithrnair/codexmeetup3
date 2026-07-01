import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { InvoiceInput } from "./invoice";

const run = promisify(execFile);

function commandParts() {
  return (process.env.DOCLING_CMD || "/opt/homebrew/bin/uvx docling").split(/\s+/).filter(Boolean);
}

async function readAllText(dir: string): Promise<string> {
  const parts: string[] = [];
  for (const name of await fs.readdir(dir)) {
    const file = path.join(dir, name);
    const stat = await fs.stat(file);
    if (stat.isDirectory()) parts.push(await readAllText(file));
    else if (/\.(txt|md|text)$/i.test(name)) parts.push(await fs.readFile(file, "utf8"));
  }
  return parts.join("\n");
}

function pick(text: string, pattern: RegExp) {
  return text.match(pattern)?.[1]?.trim() || "";
}

function dateValue(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString().slice(0, 10) : date.toISOString().slice(0, 10);
}

export function extractFields(text: string): InvoiceInput {
  const number = pick(text, /invoice\s*(?:#|number|no\.?)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9-]+)/i);
  const amount = pick(text, /(?:amount due|balance due|total|amount)\s*[:\-]?\s*([£$€]?\s?\d[\d,]*(?:\.\d{2})?)/i);
  const dueDate = pick(text, /due\s*date\s*[:\-]?\s*([A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{2,4})/i);
  const customer = pick(text, /(?:bill to|customer|client)\s*[:\-]?\s*([^\n]+?)(?=\s+(?:amount due|balance due|total|amount|due date|phone|https?:\/\/)|$)/i);
  const phone = pick(text, /(\+\d[\d\s().-]{7,}\d)/);
  const paymentLink = pick(text, /(https?:\/\/\S+)/i);

  return {
    customer: customer || "Unknown customer",
    phone: phone.replace(/[^\d+]/g, ""),
    number: number || `INV-${Date.now()}`,
    amount: amount || "",
    dueDate: dueDate ? dateValue(dueDate) : new Date().toISOString().slice(0, 10),
    status: "Open",
    paymentLink,
    notes: text.slice(0, 1200),
    source: "docling"
  };
}

export async function extractInvoice(filePath: string) {
  const [cmd, ...baseArgs] = commandParts();
  const output = await fs.mkdtemp(path.join(os.tmpdir(), "follow-up-docling-"));

  try {
    await run(cmd, [...baseArgs, "convert", "--to", "text", "--output", output, filePath], { timeout: 120000 });
    const text = (await readAllText(output)) || (await fs.readFile(filePath, "utf8").catch(() => ""));
    return { ok: true, text, fields: extractFields(text) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Docling failed";
    const text = await fs.readFile(filePath, "utf8").catch(() => "");
    return { ok: false, text, fields: extractFields(text), message };
  } finally {
    await fs.rm(output, { recursive: true, force: true });
  }
}
