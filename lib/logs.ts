import { promises as fs } from "node:fs";
import path from "node:path";

export type LogEntry = {
  timestamp: string;
  customer: string;
  call_started: boolean;
  call_ended: boolean;
  sms_sent: boolean;
  whatsapp_sent: boolean;
  conversation_summary: string;
};

const logFile = path.join(process.cwd(), "logs.json");

export async function readLogs(): Promise<LogEntry[]> {
  try {
    const logs = JSON.parse(await fs.readFile(logFile, "utf8"));
    if (!Array.isArray(logs)) return [];
    return logs.filter((log): log is LogEntry => typeof log.conversation_summary === "string");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function addLog(entry: Omit<LogEntry, "timestamp">) {
  const logs = await readLogs();
  logs.unshift({ timestamp: new Date().toISOString(), ...entry });
  await fs.writeFile(logFile, JSON.stringify(logs, null, 2));
}
