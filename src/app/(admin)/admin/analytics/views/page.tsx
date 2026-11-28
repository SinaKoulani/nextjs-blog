"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Calendar } from "@/components/shadcn/ui/calendar";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/shadcn/ui/chart";
import { fetchDailyViewAnalytics } from "@/api/services/admin/analytics.service";

type ChartMode = "daily" | "monthly";

type ChartData = {
  date: string;
  label: string;
  views: number;
};

const chartConfig = {
  views: {
    label: "Views",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

// DATE HELPERS
function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDayDifference(start: Date, end: Date) {
  const startTime = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  ).getTime();

  const endTime = new Date(
    end.getFullYear(),
    end.getMonth(),
    end.getDate(),
  ).getTime();

  return Math.round((endTime - startTime) / 86400000) + 1;
}

// API DATA MAPPER
function mapDailyViews(data: unknown[]): ChartData[] {
  return data.flatMap((item) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return [];
    }

    const record = item as Record<string, unknown>;

    const dateValue = record.date ?? record.day;
    const viewsValue = record.views ?? record.totalViews ?? record.viewCount;

    if (
      typeof dateValue !== "string" ||
      typeof viewsValue !== "number" ||
      !Number.isFinite(viewsValue)
    ) {
      return [];
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return [];
    }

    return [
      {
        date: dateValue.slice(0, 10),
        label: new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
        }).format(date),
        views: viewsValue,
      },
    ];
  });
}

export default function TotalViewsPage() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [startDate, setStartDate] = useState(addDays(today, -29));
  const [endDate, setEndDate] = useState(today);
  const [chartMode, setChartMode] = useState<ChartMode>("daily");

  const [dailyData, setDailyData] = useState<ChartData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // FETCH REAL ANALYTICS DATA
  useEffect(() => {
    let cancelled = false;

    async function loadAnalytics() {
      setIsLoading(true);
      setError(null);

      const result = await fetchDailyViewAnalytics({
        startDate: getDateKey(startDate),
        endDate: getDateKey(endDate),
      });

      if (cancelled) return;

      if (!result.isOK) {
        setError("Failed to load analytics data.");
        setDailyData([]);
        setIsLoading(false);
        return;
      }

      setDailyData(mapDailyViews(result.data));
      setIsLoading(false);
    }

    loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, [startDate, endDate]);

  // PRESET DATE RANGES
  function selectRange(days: number) {
    setStartDate(addDays(today, -(days - 1)));
    setEndDate(today);
    setChartMode(days <= 30 ? "daily" : "monthly");
  }

  // DATE SELECTION
  function handleStartDateChange(date?: Date) {
    if (!date) return;

    setStartDate(date);

    if (date > endDate) {
      setEndDate(date);
    }

    setChartMode(getDayDifference(date, endDate) <= 30 ? "daily" : "monthly");
  }

  function handleEndDateChange(date?: Date) {
    if (!date) return;

    setEndDate(date);

    setChartMode(getDayDifference(startDate, date) <= 30 ? "daily" : "monthly");
  }

  // CHART DATA
  const chartData = useMemo(() => {
    if (chartMode === "daily") {
      return dailyData;
    }

    const monthlyMap = new Map<string, ChartData>();

    dailyData.forEach((item) => {
      const monthKey = item.date.slice(0, 7);
      const existing = monthlyMap.get(monthKey);

      if (existing) {
        existing.views += item.views;
      } else {
        const date = new Date(
          Number(item.date.slice(0, 4)),
          Number(item.date.slice(5, 7)) - 1,
          1,
        );

        monthlyMap.set(monthKey, {
          date: monthKey,
          label: new Intl.DateTimeFormat("en-US", {
            month: "short",
            year: "2-digit",
          }).format(date),
          views: item.views,
        });
      }
    });

    return Array.from(monthlyMap.values());
  }, [dailyData, chartMode]);

  const totalViews = dailyData.reduce((total, item) => total + item.views, 0);

  const numberOfDays = getDayDifference(startDate, endDate);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* PAGE HEADER */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#d7dae0]">
          Total Views
        </h1>

        <p className="mt-1 text-sm text-[#828997]">
          Track your website traffic over time.
        </p>
      </div>

      {/* TOTAL VIEWS CARD */}
      <section className="rounded-2xl border border-[#3e4451] bg-[#21252b] p-6">
        <p className="text-sm text-[#828997]">Total views in selected period</p>

        <p className="mt-3 text-4xl font-semibold tracking-tight text-[#d7dae0]">
          {isLoading ? "..." : totalViews.toLocaleString()}
        </p>

        <p className="mt-2 text-xs text-[#828997]">
          {numberOfDays.toLocaleString()} days selected
        </p>
      </section>

      {/* PRESET DATE RANGES */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[#d7dae0]">
          Quick date ranges
        </h2>

        <div className="flex flex-wrap gap-2">
          {[
            { label: "7 Days", days: 7 },
            { label: "30 Days", days: 30 },
            { label: "90 Days", days: 90 },
            { label: "1 Year", days: 365 },
          ].map((range) => (
            <button
              key={range.days}
              type="button"
              onClick={() => selectRange(range.days)}
              className="rounded-lg border border-[#3e4451] bg-[#21252b] px-4 py-2 text-sm text-[#abb2bf] transition-colors hover:border-[#d19a66] hover:text-[#d19a66]"
            >
              {range.label}
            </button>
          ))}
        </div>
      </section>

      {/* CUSTOM DATE PICKER */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#d7dae0]">
            Custom date range
          </h2>

          <p className="mt-1 text-sm text-[#828997]">
            Select your start and end dates from the calendars.
          </p>
        </div>

        <div className="grid gap-6 rounded-2xl border border-[#3e4451] bg-[#21252b] p-5 md:grid-cols-2">
          {/* START DATE */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-[#d19a66]">Start Date</p>

              <p className="mt-1 text-sm text-[#d7dae0]">
                {formatDate(startDate)}
              </p>
            </div>

            <div className="overflow-x-auto">
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={handleStartDateChange}
                disabled={{ after: endDate }}
                captionLayout="dropdown"
                className="mx-auto"
              />
            </div>
          </div>

          {/* END DATE */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-[#d19a66]">End Date</p>

              <p className="mt-1 text-sm text-[#d7dae0]">
                {formatDate(endDate)}
              </p>
            </div>

            <div className="overflow-x-auto">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={handleEndDateChange}
                disabled={{
                  before: startDate,
                  after: today,
                }}
                captionLayout="dropdown"
                className="mx-auto"
              />
            </div>
          </div>
        </div>
      </section>

      {/* CHART */}
      <section className="space-y-5 rounded-2xl border border-[#3e4451] bg-[#21252b] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#d7dae0]">
              Views over time
            </h2>

            <p className="mt-1 text-xs text-[#828997]">
              {formatDate(startDate)} - {formatDate(endDate)}
            </p>
          </div>

          {/* CHART MODE */}
          <div className="flex rounded-lg border border-[#3e4451] p-1">
            <button
              type="button"
              onClick={() => setChartMode("daily")}
              className={`rounded-md px-3 py-1.5 text-xs transition-colors ${
                chartMode === "daily"
                  ? "bg-[#d19a66] text-[#282c34]"
                  : "text-[#abb2bf] hover:text-[#d19a66]"
              }`}
            >
              Daily
            </button>

            <button
              type="button"
              onClick={() => setChartMode("monthly")}
              className={`rounded-md px-3 py-1.5 text-xs transition-colors ${
                chartMode === "monthly"
                  ? "bg-[#d19a66] text-[#282c34]"
                  : "text-[#abb2bf] hover:text-[#d19a66]"
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex h-[320px] items-center justify-center text-sm text-[#828997]">
            Loading analytics...
          </div>
        ) : error ? (
          <div className="flex h-[320px] items-center justify-center text-sm text-[#e06c75]">
            {error}
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex h-[320px] items-center justify-center text-sm text-[#828997]">
            No views data available for this date range.
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[320px] w-full">
            <BarChart
              accessibilityLayer
              data={chartData}
              margin={{
                top: 12,
                right: 12,
                left: 0,
                bottom: 8,
              }}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />

              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                minTickGap={20}
                tick={{
                  fill: "var(--muted-foreground)",
                  fontSize: 12,
                }}
              />

              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                width={45}
                tick={{
                  fill: "var(--muted-foreground)",
                  fontSize: 12,
                }}
              />

              <ChartTooltip
                cursor={{ fill: "var(--accent)", opacity: 0.3 }}
                content={<ChartTooltipContent />}
              />

              <Bar
                dataKey="views"
                fill="var(--color-views)"
                radius={[5, 5, 0, 0]}
                maxBarSize={45}
              />
            </BarChart>
          </ChartContainer>
        )}
      </section>
    </div>
  );
}
