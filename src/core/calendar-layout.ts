import type { CalendarCell, CalendarLayout } from "./types.js";

export function orderCalendarCells(cells: readonly CalendarCell[], layout: CalendarLayout): readonly CalendarCell[] {
  if (layout === "horizontal") return cells;
  return cells;
}
