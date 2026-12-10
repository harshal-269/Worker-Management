import { isAxiosError } from "axios";
export function apiError(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined;
  const data: unknown = error.response?.data;
  if (typeof data === "string") return data || undefined;
  if (data && typeof data === "object") {
    for (const key of ["message", "error"] as const) {
      const value = (data as Record<string, unknown>)[key];
      if (typeof value === "string" && value) return value;
    }
  }
  return undefined;
}
