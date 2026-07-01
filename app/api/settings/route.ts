import { readSettings, writeSettings, type SchedulerSettings } from "@/lib/invoice";

export async function GET() {
  return Response.json(await readSettings());
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<SchedulerSettings>;
  const settings: SchedulerSettings = {
    enabled: Boolean(body.enabled),
    daysAfterDue: Math.max(0, Math.min(90, Number(body.daysAfterDue) || 0)),
    checkEveryMinutes: Math.max(1, Math.min(1440, Number(body.checkEveryMinutes) || 60))
  };
  await writeSettings(settings);
  return Response.json(settings);
}
