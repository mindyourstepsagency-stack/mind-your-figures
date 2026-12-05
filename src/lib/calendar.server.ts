const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";

export async function calendarRequest<T>(path: string, init?: RequestInit, allowMissing = false): Promise<T | null> {
  const key = process.env["LOVABLE_API_KEY"];
  const connection = process.env["GOOGLE_CALENDAR_API_KEY"];
  if (!key || !connection) throw new Error("Google Agenda is nog niet beschikbaar. Controleer de verbinding.");
  const response = await fetch(`${GATEWAY_URL}${path}`, { ...init, headers: { Authorization: `Bearer ${key}`, "X-Connection-Api-Key": connection, "Content-Type": "application/json" } });
  if (response.status === 404 && allowMissing) return null;
  if (!response.ok) {
    const body = await response.text();
    console.error(`Google Agenda [${response.status}]: ${body}`);
    throw new Error(`Google Agenda [${response.status}]: ${body}`);
  }
  return await response.json() as T;
}