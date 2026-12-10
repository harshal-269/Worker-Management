export const bookingReference = (id: number) => `LW-BK-${String(id).padStart(4, "0")}`;
export function bookingSchedule(value?: string | null) {
  if (!value) return "Schedule unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Schedule unavailable";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}
