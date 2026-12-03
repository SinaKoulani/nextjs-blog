"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { fetchDailyViewAnalytics, fetchPostAnalytics, getPostViewCount } from "@/api/services/admin/analytics.service";
import { Calendar } from "@/components/shadcn/ui/calendar";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/shadcn/ui/chart";
import {
  mapDailyViews,
  type ChartData,
} from "./views-chart-data";

type ChartMode = "daily" | "monthly";

type DateBucket = {
  startDate: string;
  endDate: string;
};

type ViewsChartProps = {
  postId?: number;
  title?: string;
  description?: string;
};

const chartConfig = {
  views: {
    label: "Views",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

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
  const startTime = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  const endTime = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

  return Math.round((endTime - startTime) / 86_400_000) + 1;
}

function createDateBuckets(start: Date, end: Date, mode: ChartMode): DateBucket[] {
  const buckets: DateBucket[] = [];

  if (mode === "daily") {
    for (let date = start; date <= end; date = addDays(date, 1)) {
      const dateKey = getDateKey(date);
      buckets.push({ startDate: dateKey, endDate: dateKey });
    }
    return buckets;
  }

  let cursor = new Date(start);
  while (cursor <= end) {
    const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    const bucketEnd = monthEnd < end ? monthEnd : end;
    buckets.push({
      startDate: getDateKey(cursor),
      endDate: getDateKey(bucketEnd),
    });
    cursor = addDays(bucketEnd, 1);
  }

  return buckets;
}

function aggregateMonthlyViews(data: ChartData[]): ChartData[] {
  const monthlyMap = new Map<string, ChartData>();

  data.forEach((item) => {
    const monthKey = item.date.slice(0, 7);
    const existing = monthlyMap.get(monthKey);

    if (existing) {
      existing.views += item.views;
      return;
    }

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
  });

  return Array.from(monthlyMap.values());
}

export function ViewsAnalyticsChart({
  postId,
  title = "Total Views",
  description,
}: ViewsChartProps) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [startDate, setStartDate] = useState(addDays(today, -29));
  const [endDate, setEndDate] = useState(today);
  const [chartMode, setChartMode] = useState<ChartMode>("daily");
  const [dailyData, setDailyData] = useState<ChartData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAnalytics() {
      setIsLoading(true);
      setError(null);

      if (postId === undefined) {
        const result = await fetchDailyViewAnalytics({
          startDate: getDateKey(startDate),
          endDate: getDateKey(endDate),
        });

        if (cancelled) return;

        if (!result.isOK) {
          setError(result.error.displayMessage);
          setDailyData([]);
          setIsLoading(false);
          return;
        }

        setDailyData(mapDailyViews(result.data));
        setIsLoading(false);
        return;
      }

      if (!Number.isInteger(postId) || postId <= 0) {
        setError("Invalid post ID.");
        setDailyData([]);
        setIsLoading(false);
        return;
      }

      const buckets = createDateBuckets(startDate, endDate, chartMode);
      const postData: ChartData[] = [];

      for (let offset = 0; offset < buckets.length; offset += 5) {
        const batch = buckets.slice(offset, offset + 5);
        const results = await Promise.all(
          batch.map(async (bucket) => ({
            bucket,
            result: await fetchPostAnalytics(postId, bucket),
          })),
        );

        if (cancelled) return;

        const failed = results.find(({ result }) => !result.isOK);
        if (failed && !failed.result.isOK) {
          setError(failed.result.error.displayMessage);
          setDailyData([]);
          setIsLoading(false);
          return;
        }

        for (const { bucket, result } of results) {
          if (!result.isOK) continue;

          const views = getPostViewCount(result.data);
          if (views === null) {
            setError("The analytics API did not return a view count.");
            setDailyData([]);
            setIsLoading(false);
            return;
          }

          const bucketDate = new Date(`${bucket.startDate}T00:00:00`);
          const label =
            bucket.startDate === bucket.endDate
              ? new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  day: "numeric",
                }).format(bucketDate)
              : new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  year: "2-digit",
                }).format(bucketDate);

          postData.push({
            date: bucket.startDate,
            label,
            views,
          });
        }
      }

      if (!cancelled) {
        setDailyData(postData);
        setIsLoading(false);
      }
    }

    void loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, [chartMode, endDate, postId, startDate]);

  function selectRange(days: number) {
    setStartDate(addDays(today, -(days - 1)));
    setEndDate(today);
    setChartMode(days <= 30 ? "daily" : "monthly");
  }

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

  const chartData = useMemo(
    () =>
      chartMode === "daily" || postId !== undefined
        ? dailyData
        : aggregateMonthlyViews(dailyData),
    [chartMode, dailyData, postId],
  );

  const totalViews = dailyData.reduce((total, item) => total + item.views, 0);
  const numberOfDays = getDayDifference(startDate, endDate);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[#d7dae0]">
          {title}
        </h2>
        <p className="mt-1 text-sm text-[#828997]">
          {description ?? "Track views over a selected date range."}
        </p>
      </div>

      <section className="rounded-2xl border border-[#3e4451] bg-[#21252b] p-6">
        <p className="text-sm text-[#828997]">Views in selected period</p>
        <p className="mt-3 text-4xl font-semibold tracking-tight text-[#d7dae0]">
          {isLoading ? "..." : totalViews.toLocaleString()}
        </p>
        <p className="mt-2 text-xs text-[#828997]">
          {numberOfDays.toLocaleString()} days selected
        </p>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-medium text-[#d7dae0]">Quick date ranges</h3>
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

      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-[#d7dae0]">
            Custom date range
          </h3>
          <p className="mt-1 text-sm text-[#828997]">
            Select your start and end dates from the calendars.
          </p>
        </div>

        <div className="grid gap-6 rounded-2xl border border-[#3e4451] bg-[#21252b] p-5 md:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm font-medium text-[#d19a66]">Start Date</p>
            <p className="text-sm text-[#d7dae0]">{formatDate(startDate)}</p>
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

          <div className="space-y-3">
            <p className="text-sm font-medium text-[#d19a66]">End Date</p>
            <p className="text-sm text-[#d7dae0]">{formatDate(endDate)}</p>
            <div className="overflow-x-auto">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={handleEndDateChange}
                disabled={{ before: startDate, after: today }}
                captionLayout="dropdown"
                className="mx-auto"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-[#3e4451] bg-[#21252b] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#d7dae0]">
              Views over time
            </h3>
            <p className="mt-1 text-xs text-[#828997]">
              {formatDate(startDate)} - {formatDate(endDate)}
            </p>
          </div>

          <div className="flex rounded-lg border border-[#3e4451] p-1">
            {(["daily", "monthly"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setChartMode(mode)}
                disabled={
                  postId !== undefined &&
                  mode === "daily" &&
                  numberOfDays > 62
                }
                className={`rounded-md px-3 py-1.5 text-xs capitalize transition-colors ${
                  chartMode === mode
                    ? "bg-[#d19a66] text-[#282c34]"
                    : "text-[#abb2bf] hover:text-[#d19a66]"
                } disabled:cursor-not-allowed disabled:opacity-40 ${
                  postId !== undefined &&
                  mode === "daily" &&
                  numberOfDays > 62
                    ? "hover:text-[#abb2bf]"
                    : ""
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="flex h-[320px] items-center justify-center text-sm text-[#828997]">
            Loading analytics...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex h-[320px] items-center justify-center text-sm text-[#e06c75]"
          >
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
              margin={{ top: 12, right: 12, left: 0, bottom: 8 }}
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
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                width={45}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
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
