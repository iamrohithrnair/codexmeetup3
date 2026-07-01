import { readLogs } from "@/lib/logs";

export async function GET() {
  return Response.json(await readLogs());
}
