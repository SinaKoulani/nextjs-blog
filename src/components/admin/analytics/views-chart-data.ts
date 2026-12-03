export type ChartData = {
  date: string;
  label: string;
  views: number;
};

export function mapDailyViews(data: unknown[]): ChartData[] {
  return data.flatMap((item) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return [];
    }

    const record = item as Record<string, unknown>;
    const dateValue = record.date ?? record.day;
    const viewsValue = record.views ?? record.totalViews ?? record.viewCount;
    const views =
      typeof viewsValue === "number"
        ? viewsValue
        : typeof viewsValue === "string" && viewsValue.trim() !== ""
          ? Number(viewsValue)
          : Number.NaN;

    if (
      typeof dateValue !== "string" ||
      !Number.isSafeInteger(views) ||
      views < 0
    ) {
      return [];
    }

    const dateKey = dateValue.slice(0, 10);
    const date = new Date(`${dateKey}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return [];
    }

    return [
      {
        date: dateKey,
        label: new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
        }).format(date),
        views,
      },
    ];
  });
}
