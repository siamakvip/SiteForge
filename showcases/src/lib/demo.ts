"use client";

/* Demo-flow helpers: localStorage-backed lists + deterministic codes. */

import { useLayoutEffect, useState } from "react";

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** Deterministic-looking demo code, e.g. makeCode("NOH") -> "NOH-4821" */
export function makeCode(prefix: string, fa = true): string {
  const n = Math.floor(1000 + Math.random() * 9000);
  const raw = `${prefix}-${n}`;
  return fa ? toFaDigits(raw) : raw;
}

export type DemoEntry = { id: string; code: string; createdAt: string; [k: string]: unknown };

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/** Demo list hook: entries persist across reloads, newest first. */
export function useDemoList(key: string): {
  items: DemoEntry[];
  add: (entry: Omit<DemoEntry, "id" | "code" | "createdAt"> & { code?: string }) => DemoEntry;
  remove: (id: string) => void;
  ready: boolean;
} {
  const [items, setItems] = useState<DemoEntry[]>([]);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    setItems(read<DemoEntry[]>(key) ?? []);
    setReady(true);
  }, [key]);

  const persist = (next: DemoEntry[]) => {
    setItems(next);
    write(key, next);
  };

  return {
    items,
    ready,
    add: (entry) => {
      const full: DemoEntry = {
        id: `${Date.now()}-${Math.floor(Math.random() * 999)}`,
        code: entry.code ?? makeCode("DM"),
        createdAt: new Date().toISOString(),
        ...entry,
      };
      persist([full, ...items]);
      return full;
    },
    remove: (id) => persist(items.filter((x) => x.id !== id)),
  };
}

/** Countdown to a future ISO date; returns passed=true when done. */
export function useCountdown(targetISO: string): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  passed: boolean;
} {
  const [now, setNow] = useState<number | null>(null);
  useLayoutEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const target = new Date(targetISO).getTime();
  if (now === null || Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, passed: false };
  }
  const diff = target - now;
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, passed: true };
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
    passed: false,
  };
}

/** Nights between two yyyy-mm-dd strings; 0 when invalid/reversed. */
export function nightsBetween(from: string, to: string): number {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  if (!a || !b || b <= a) return 0;
  return Math.round((b - a) / 86400000);
}

/** Persian currency formatter (تومان). */
export function toman(n: number): string {
  return toFaDigits(n.toLocaleString("en-US").replace(/,/g, "٬")) + " تومان";
}

export function faNum(n: number): string {
  return toFaDigits(n.toLocaleString("en-US").replace(/,/g, "٬"));
}
