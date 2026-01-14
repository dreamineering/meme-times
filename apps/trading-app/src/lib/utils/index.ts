import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "...";
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "completed":
      return "text-green-500";
    case "running":
      return "text-blue-500";
    case "failed":
      return "text-red-500";
    case "pending":
    default:
      return "text-muted-foreground";
  }
}

export function getVerdictColor(verdict: string | null): string {
  switch (verdict) {
    case "APE":
      return "text-green-500 bg-green-500/10";
    case "WATCH":
      return "text-yellow-500 bg-yellow-500/10";
    case "AVOID":
      return "text-red-500 bg-red-500/10";
    default:
      return "text-muted-foreground bg-muted";
  }
}

export function getRiskScoreColor(score: number | null): string {
  if (score === null) return "text-muted-foreground";
  if (score <= 3) return "text-green-500";
  if (score <= 6) return "text-yellow-500";
  return "text-red-500";
}
