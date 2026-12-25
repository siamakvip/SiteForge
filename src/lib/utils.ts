import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { localeMeta } from "@/i18n/locales";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUsd(cents: number) {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(localeMeta(locale)?.intl ?? "en-US", {
    dateStyle: "medium",
  }).format(date);
}

export function formatNumber(n: number, locale: string) {
  return new Intl.NumberFormat(localeMeta(locale)?.intl ?? "en-US").format(n);
}
