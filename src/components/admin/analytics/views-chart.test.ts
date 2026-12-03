import { describe, expect, it } from "vitest";
import { mapDailyViews } from "./views-chart-data";

describe("mapDailyViews", () => {
  it("maps numeric and PostgreSQL string counts", () => {
    const result = mapDailyViews([
      { date: "2026-11-28", views: "12" },
      { date: "2026-11-29", views: 4 },
    ]);

    expect(result.map(({ date, views }) => ({ date, views }))).toEqual([
      { date: "2026-11-28", views: 12 },
      { date: "2026-11-29", views: 4 },
    ]);
  });

  it("ignores invalid counts and dates", () => {
    const result = mapDailyViews([
      { date: "2026-11-28", views: "not-a-number" },
      { date: "invalid-date", views: "5" },
    ]);

    expect(result).toEqual([]);
  });
});
