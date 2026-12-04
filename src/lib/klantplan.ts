/** Klantplan rules ported from the original MYS dashboard. */
export const PAINS = [
  ["lead", "Aanvragen worden niet snel of niet opgevolgd"],
  ["noshow", "Afspraken worden vergeten of niet nagekomen"],
  ["review", "Geen of weinig reviews"],
  ["manual", "Veel handmatig overtypen tussen systemen"],
  ["overzicht", "Geen overzicht van klanten en offertes"],
  ["site", "Website ontbreekt of levert geen aanvragen op"],
] as const;
export type Pain = (typeof PAINS)[number][0];
export const CHANNELS = ["SMS", "E-mail", "WhatsApp"] as const;

export interface PlanInput { name: string; sector: string; hasWebsite: boolean; pains: Pain[]; channels: string[]; ai: string }
export interface Step { d: string; t: string; k: string[] }
export interface Plan { steps: Step[]; workflows: [string, string, string][]; questions: string[]; text: string }

const painLabel = (p: Pain) => PAINS.find((x) => x[0] === p)?.[1] ?? p;

export function buildPlan(i: PlanInput): Plan {
  const pains = [...i.pains];
  if (!i.hasWebsite && !pains.includes("site")) pains.push("site");
  const has = (p: Pain) => pains.includes(p);
  const sec = i.sector.trim() || "onbekend";
  const ch = i.channels.join(", ") || "e-mail";
  const steps: Step[] = [];
  const wf: [string, string, string][] = [];
  steps.push({ d: "Diagnose", t: "Gratis gesprek van ca. 30 minuten", k: ["Pijnpunten toetsen: " + (pains.map(painLabel).join("; ") || "nog geen gekozen"), "Alleen relevante vragen stellen; oorzaak en impact vaststellen", "Eén oplossing kiezen om mee te starten"] });
  if (has("site")) steps.push({ d: "Website", t: "Site die aanvragen oplevert", k: ["Aanbod: gratis website, de klant betaalt enkel de domeinnaam", "Intake: logo, beelden, diensten en contactgegevens", "Voorbeeld tonen en feedback; na goedkeuring online", "Website bouwen in GoHighLevel (gekozen tool)", "Formulier maakt automatisch een GHL-contact aan", "Knop Plan een gesprek naar de agenda"] });
  if (has("noshow") || has("lead")) {
    steps.push({ d: "Booking", t: "Van aanvraag tot afspraak", k: ["Agenda en boekingslink in GHL", "Bevestiging via " + ch, "Reminders 24u en 2u vooraf", "Pipeline-stage volgt de afspraak"] });
    wf.push(["Workflow 02 – Afspraak-reminders", "mys-afspraak-gepland", "Bij geboekte afspraak: reminders 24u en 2u"]);
  }
  const a: string[] = [];
  if (has("lead")) {
    a.push("Chatbot/voice-agent in GHL die kwalificeert en een gesprek boekt", `Workflow 01: AI (${i.ai.trim() || "AI-provider nog open"}) bepaalt urgentie, type en samenvatting; n8n schrijft terug naar GHL`);
    wf.push(["Workflow 01 – Lead-kwalificatie", "mys-lead-ontvangen", "Bij nieuwe lead: AI-kwalificatie, dan SMS of e-mail met boekingslink"]);
  }
  if (has("review")) {
    a.push("Review-verzoek na de afspraak en herinnering na 7 dagen");
    wf.push(["Workflow 03 – Follow-up", "mys-afspraak-voltooid", "Na afspraak: review-mail, na 7 dagen herinnering"]);
  }
  if (has("manual") || has("overzicht")) {
    a.push("Maatwerk-workflow in n8n voor overtypen/overzicht: in de diagnose vaststellen wat precies gekoppeld moet worden");
    wf.push(["Maatwerk-workflow (te definiëren)", "nog te bepalen", "Na diagnose vast te stellen"]);
  }
  if (i.channels.includes("WhatsApp")) a.push("WhatsApp pas na Meta-verificatie en goedgekeurde sjablonen");
  if (a.length) { a.push("n8n-hosting per klant kiezen: zelf hosten of n8n Cloud"); steps.push({ d: "Automations", t: "Assistent en workflows", k: a }); }
  steps.push({ d: "Onderhoud", t: "Meten en verbeteren", k: ["Resultaten meten en workflows monitoren", "Daarna pas het volgende probleem oppakken"] });
  const q = ["Waar komen nieuwe aanvragen nu binnen en wie volgt ze op?", "Hoeveel tijd gaat per week naar handmatig overtypen of navragen?", "Welke systemen gebruikt het bedrijf nu al?", "Wat is het gewenste resultaat over 3 maanden?"];
  if (sec.toLowerCase().includes("zonwering")) q.push("Is er een seizoenspiek en hoe wordt dan opgevolgd? (toetsen)", "Hoe lang duurt het van aanvraag tot offerte?", "Hoe worden meting- en plaatsingsafspraken ingepland?");
  const text = `Klantplan ${i.name || "klant"} (sector: ${sec})\n\n` +
    steps.map((x, n) => `${n + 1}. ${x.d} – ${x.t}\n` + x.k.map((k) => "   - " + k).join("\n")).join("\n") +
    "\n\nWorkflows:\n" + (wf.map((w) => `- ${w[0]} (/webhook/${w[1]}): ${w[2]}`).join("\n") || "- geen") +
    "\n\nVragen voor de diagnose:\n" + q.map((x) => "- " + x).join("\n");
  return { steps, workflows: wf, questions: q, text };
}

/** Fills {placeholders} in a cold call script. */
export function fillScript(body: string, v: { bedrijf?: string | null | undefined; contact?: string | null | undefined; sector?: string | null | undefined; pijnpunt?: string | null | undefined; naam: string; merk: string }) {
  return body
    .replace(/\{bedrijf\}/g, v.bedrijf || "[bedrijf]").replace(/\{contact\}/g, v.contact || "[contact]")
    .replace(/\{sector\}/g, v.sector || "[sector]").replace(/\{pijnpunt\}/g, v.pijnpunt ? `(${v.pijnpunt})` : "")
    .replace(/\{naam\}/g, v.naam).replace(/\{merk\}/g, v.merk);
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/<[^>]+>/g, " ");
/** Every search word must appear in category, title or text. */
export function searchKb<T extends { cat: string; title: string; text: string }>(items: T[], q: string): T[] {
  const ws = norm(q).split(/[^a-z0-9]+/).filter(Boolean);
  if (!ws.length) return items;
  return items.filter((k) => { const h = norm(`${k.cat} ${k.title} ${k.text}`); return ws.every((w) => h.includes(w)); });
}
