// Časovni pas študentskega doma
export const APP_TIME_ZONE = "Europe/Ljubljana";

// Pridobivanje današnjega datuma v slovenskem časovnem pasu
export function getTodayDate(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;
  const day = parts.find((part) => part.type === "day")!.value;

  return `${year}-${month}-${day}`;
}

// Prištevanje ali odštevanje dni od izbranega datuma
export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);

  result.setUTCDate(result.getUTCDate() + days);

  return result.toISOString().slice(0, 10);
}

// Oblikovanje datuma za prikaz uporabniku
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("sl-SI", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

// Oblikovanje ure termina v slovenskem časovnem pasu
export function formatTime(dateTime: string): string {
  return new Intl.DateTimeFormat("sl-SI", {
    timeZone: APP_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(dateTime));
}

// Oblikovanje začetka in konca termina
export function formatTimeRange(
  start: string,
  end: string,
): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

// Pretvorba časovnega zapisa v datum v slovenskem časovnem pasu
export function getDateFromDateTime(dateTime: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(dateTime));

  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;
  const day = parts.find((part) => part.type === "day")!.value;

  return `${year}-${month}-${day}`;
}