import { promises as fs } from "node:fs";
import path from "node:path";

export type Invoice = {
  id: string;
  customer: string;
  phone: string;
  number: string;
  amount: string;
  dueDate: string;
  status: "Open" | "Past Due" | "Paid";
  paymentLink: string;
  notes: string;
  source: "manual" | "docling" | "demo";
  createdAt: string;
  lastCallAt?: string;
};

export type SchedulerSettings = {
  enabled: boolean;
  daysAfterDue: number;
  checkEveryMinutes: number;
};

export type InvoiceInput = Omit<Invoice, "id" | "source" | "createdAt" | "lastCallAt"> & {
  id?: string;
  source?: Invoice["source"];
};

const invoicesFile = path.join(process.cwd(), "invoices.json");
const settingsFile = path.join(process.cwd(), "settings.json");

export const defaultSettings: SchedulerSettings = {
  enabled: false,
  daysAfterDue: 7,
  checkEveryMinutes: 60
};

export const defaultInvoice: Invoice = {
  id: "demo-invoice",
  customer: "Rockit",
  phone: process.env.MY_PHONE_NUMER ?? process.env.MY_PHONE_NUMBER ?? process.env.DEMO_CUSTOMER_PHONE ?? "+44XXXXXXXXXX",
  number: "INV-1008",
  amount: "£1,250",
  dueDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  status: "Past Due",
  paymentLink: "https://example.com/pay/INV-1008",
  notes: "",
  source: "demo",
  createdAt: new Date().toISOString()
};

export function followUpMessage(invoice: Invoice) {
  return `Thanks for taking the call

Here is your secure payment link:

${invoice.paymentLink}

If you need another copy of the invoice just reply here.`;
}

export async function readInvoices(): Promise<Invoice[]> {
  try {
    const invoices = JSON.parse(await fs.readFile(invoicesFile, "utf8"));
    return Array.isArray(invoices) && invoices.length ? invoices : [defaultInvoice];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [defaultInvoice];
    throw error;
  }
}

export async function writeInvoices(invoices: Invoice[]) {
  await fs.writeFile(invoicesFile, JSON.stringify(invoices, null, 2));
}

function normalize(input: InvoiceInput, existing?: Invoice): Invoice {
  return {
    id: input.id || existing?.id || crypto.randomUUID(),
    customer: input.customer.trim(),
    phone: input.phone.trim(),
    number: input.number.trim(),
    amount: input.amount.trim(),
    dueDate: input.dueDate,
    status: input.status,
    paymentLink: input.paymentLink.trim(),
    notes: input.notes.trim(),
    source: input.source ?? existing?.source ?? "manual",
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    lastCallAt: existing?.lastCallAt
  };
}

export async function upsertInvoice(input: InvoiceInput): Promise<Invoice> {
  const invoices = await readInvoices();
  const index = invoices.findIndex((item) => item.id === input.id);
  const invoice = normalize(input, index >= 0 ? invoices[index] : undefined);
  if (index >= 0) invoices[index] = invoice;
  else invoices.unshift(invoice);

  await writeInvoices(invoices);
  return invoice;
}

export async function getInvoice(id?: string): Promise<Invoice> {
  const invoices = await readInvoices();
  return invoices.find((invoice) => invoice.id === id) ?? invoices[0] ?? defaultInvoice;
}

export async function readSettings(): Promise<SchedulerSettings> {
  try {
    return { ...defaultSettings, ...JSON.parse(await fs.readFile(settingsFile, "utf8")) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return defaultSettings;
    throw error;
  }
}

export async function writeSettings(settings: SchedulerSettings) {
  await fs.writeFile(settingsFile, JSON.stringify(settings, null, 2));
}

export function isReadyForCall(invoice: Invoice, settings: SchedulerSettings, now = new Date()) {
  if (invoice.status === "Paid") return false;
  const due = new Date(`${invoice.dueDate}T00:00:00Z`).getTime();
  const callAt = due + settings.daysAfterDue * 24 * 60 * 60 * 1000;
  return Number.isFinite(callAt) && callAt <= now.getTime() && !invoice.lastCallAt;
}

export async function markInvoiceCalled(id: string) {
  const invoices = await readInvoices();
  const invoice = invoices.find((item) => item.id === id);
  if (invoice) {
    invoice.lastCallAt = new Date().toISOString();
    await writeInvoices(invoices);
  }
}
