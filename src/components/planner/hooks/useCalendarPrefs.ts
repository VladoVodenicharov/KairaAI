import { useCallback, useEffect, useState } from "react";

const KEY = "kaira.missions.calendar.cursor.v1";

function readCursor(): Date {
  if (typeof window === "undefined") return new Date();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return new Date();
    const d = new Date(raw);
    return isNaN(d.getTime()) ? new Date() : d;
  } catch {
    return new Date();
  }
}

export function useCalendarPrefs() {
  const [cursor, setCursorState] = useState<Date>(() => new Date());

  useEffect(() => {
    setCursorState(readCursor());
  }, []);

  const setCursor = useCallback((d: Date) => {
    setCursorState(d);
    try {
      window.localStorage.setItem(KEY, d.toISOString());
    } catch {
      // ignore
    }
  }, []);

  return { cursor, setCursor };
}
