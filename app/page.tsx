"use client";

import { useEffect, useMemo, useState } from "react";

type Invoice = {
  id?: string;
  customer: string;
  phone: string;
  number: string;
  amount: string;
  dueDate: string;
  status: "Open" | "Past Due" | "Paid";
  paymentLink: string;
  notes: string;
  source?: "manual" | "docling" | "demo";
  lastCallAt?: string;
};

type Settings = {
  enabled: boolean;
  daysAfterDue: number;
  checkEveryMinutes: number;
};

type LogEntry = {
  timestamp: string;
  customer: string;
  conversation_summary: string;
};

const emptyInvoice: Invoice = {
  customer: "",
  phone: "",
  number: "",
  amount: "",
  dueDate: "",
  status: "Open",
  paymentLink: "",
  notes: "",
  source: "manual"
};

function newInvoice(): Invoice {
  return { ...emptyInvoice, dueDate: new Date().toISOString().slice(0, 10) };
}

const defaultSettings: Settings = {
  enabled: false,
  daysAfterDue: 7,
  checkEveryMinutes: 60
};

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Request failed");
  return body as T;
}

function dueLabel(invoice: Invoice, daysAfterDue: number) {
  const due = new Date(`${invoice.dueDate}T00:00:00`);
  const callAt = new Date(due.getTime() + daysAfterDue * 24 * 60 * 60 * 1000);
  return Number.isNaN(callAt.getTime()) ? "Not scheduled" : callAt.toLocaleDateString();
}

export default function Home() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [form, setForm] = useState<Invoice>(emptyInvoice);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");

  const active = useMemo(() => invoices.find((invoice) => invoice.id === form.id), [form.id, invoices]);
  const overdueCount = invoices.filter((invoice) => invoice.status !== "Paid" && new Date(invoice.dueDate) < new Date()).length;

  async function load() {
    const [nextInvoices, nextSettings, nextLogs] = await Promise.all([
      json<Invoice[]>("/api/invoices"),
      json<Settings>("/api/settings"),
      json<LogEntry[]>("/api/logs")
    ]);
    setInvoices(nextInvoices);
    setSettings(nextSettings);
    setLogs(nextLogs);
    setForm((current) => current.id ? current : nextInvoices[0] || newInvoice());
  }

  async function saveInvoice() {
    setBusy("save");
    try {
      const saved = await json<Invoice>("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      setMessage(`Saved ${saved.number}.`);
      await load();
      setForm(saved);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed");
    } finally {
      setBusy("");
    }
  }

  async function action(path: string, name: string) {
    if (!form.id) return;
    setBusy(name);
    try {
      const result = await json<{ message: string }>(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: form.id })
      });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action failed");
    } finally {
      setBusy("");
    }
  }

  async function saveSettings() {
    setBusy("settings");
    try {
      const saved = await json<Settings>("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      setSettings(saved);
      setMessage("Scheduler settings saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Settings save failed");
    } finally {
      setBusy("");
    }
  }

  async function runScheduler() {
    setBusy("scheduler");
    try {
      const result = await json<{ message: string }>("/api/scheduler/run", { method: "POST" });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Scheduler failed");
    } finally {
      setBusy("");
    }
  }

  async function uploadInvoice(file: File) {
    const data = new FormData();
    data.set("invoice", file);
    setBusy("extract");
    try {
      const result = await json<{ ok: boolean; fields: Invoice; message?: string }>("/api/extract-invoice", {
        method: "POST",
        body: data
      });
      setForm({ ...newInvoice(), ...result.fields, source: "docling" });
      setMessage(result.ok ? "Docling extracted invoice fields. Review and save." : result.message || "Docling unavailable. Fill details manually.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Extraction failed");
    } finally {
      setBusy("");
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!settings.enabled) return;
    const id = window.setInterval(runScheduler, settings.checkEveryMinutes * 60 * 1000);
    return () => window.clearInterval(id);
  }, [settings.enabled, settings.checkEveryMinutes]);

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">Receivables operations</p>
          <h1>Pay me maybe</h1>
        </div>
        <div className="metrics">
          <span><strong>{invoices.length}</strong> invoices</span>
          <span><strong>{overdueCount}</strong> overdue</span>
          <span><strong>{settings.daysAfterDue}</strong> day delay</span>
        </div>
      </header>

      <section className="grid">
        <div className="panel span-2">
          <div className="section-head">
            <div>
              <h2>Invoices</h2>
              <p>Add manually or extract with Docling OCR.</p>
            </div>
            <button className="btn secondary" onClick={() => setForm(newInvoice())}>New invoice</button>
          </div>

          <div className="table">
            <div className="row header">
              <span>Customer</span>
              <span>Invoice</span>
              <span>Due</span>
              <span>Status</span>
              <span>Call after</span>
            </div>
            {invoices.map((invoice) => (
              <button className={`row ${invoice.id === form.id ? "selected" : ""}`} key={invoice.id} onClick={() => setForm(invoice)}>
                <span>{invoice.customer}</span>
                <span>{invoice.number}</span>
                <span>{invoice.dueDate}</span>
                <span>{invoice.status}</span>
                <span>{dueLabel(invoice, settings.daysAfterDue)}</span>
              </button>
            ))}
          </div>
        </div>

        <aside className="panel">
          <h2>Scheduler</h2>
          <label className="toggle">
            <input checked={settings.enabled} type="checkbox" onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })} />
            Enabled
          </label>
          <label>
            Days after due date
            <input min="0" max="90" type="number" value={settings.daysAfterDue} onChange={(event) => setSettings({ ...settings, daysAfterDue: Number(event.target.value) })} />
          </label>
          <label>
            Check every minutes
            <input min="1" max="1440" type="number" value={settings.checkEveryMinutes} onChange={(event) => setSettings({ ...settings, checkEveryMinutes: Number(event.target.value) })} />
          </label>
          <div className="actions vertical">
            <button className="btn primary" disabled={Boolean(busy)} onClick={saveSettings}>Save schedule</button>
            <button className="btn secondary" disabled={Boolean(busy)} onClick={runScheduler}>Run check now</button>
          </div>
        </aside>

        <section className="panel span-2">
          <div className="section-head">
            <div>
              <h2>Invoice details</h2>
              <p>{active ? `Editing ${active.number}` : "Create a follow-up target."}</p>
            </div>
            <label className="upload">
              {busy === "extract" ? "Extracting..." : "Upload invoice"}
              <input accept=".pdf,.png,.jpg,.jpeg,.txt" disabled={Boolean(busy)} type="file" onChange={(event) => event.target.files?.[0] && uploadInvoice(event.target.files[0])} />
            </label>
          </div>

          <div className="form-grid">
            <label>Customer<input value={form.customer} onChange={(event) => setForm({ ...form, customer: event.target.value })} /></label>
            <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
            <label>Invoice number<input value={form.number} onChange={(event) => setForm({ ...form, number: event.target.value })} /></label>
            <label>Amount<input value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            <label>Due date<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
            <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as Invoice["status"] })}><option>Open</option><option>Past Due</option><option>Paid</option></select></label>
            <label className="wide">Payment link<input value={form.paymentLink} onChange={(event) => setForm({ ...form, paymentLink: event.target.value })} /></label>
            <label className="wide">Notes<textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
          </div>

          <div className="actions">
            <button className="btn primary" disabled={Boolean(busy)} onClick={saveInvoice}>{busy === "save" ? "Saving..." : "Save invoice"}</button>
            <button className="btn secondary" disabled={Boolean(busy) || !form.id} onClick={() => action("/api/trigger-call", "call")}>Trigger call</button>
            <button className="btn secondary" disabled={Boolean(busy) || !form.id} onClick={() => action("/api/trigger-whatsapp", "whatsapp")}>Send follow-up</button>
          </div>
          <p className="message" role="status" aria-live="polite">{message}</p>
        </section>

        <aside className="panel">
          <h2>Activity</h2>
          <div className="log-list">
            {logs.length ? logs.slice(0, 8).map((log) => (
              <article className="log" key={log.timestamp}>
                <time dateTime={log.timestamp}>{new Date(log.timestamp).toLocaleString()}</time>
                <p><strong>{log.customer}</strong> · {log.conversation_summary}</p>
              </article>
            )) : <p className="empty">No logs yet.</p>}
          </div>
        </aside>
      </section>
    </main>
  );
}
