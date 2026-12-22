import { ChevronLeft, ChevronRight } from "lucide-react";
import { localDay, type Task } from "@/lib/api";

export function MonthGrid({ tasks, selected, today, select }: {
  tasks: Task[]; selected: string; today: string; select: (value: string) => void;
}) {
  const current = new Date(selected + "T12:00");
  const date = (day: number, offset = 0) => new Date(current.getFullYear(), current.getMonth() + offset, day, 12);
  const padding = (date(1).getDay() + 6) % 7;
  const counts = new Map<string, { total: number; done: number }>();
  for (const task of tasks) {
    const count = counts.get(task.dueDate) || { total: 0, done: 0 };
    count.total++;
    if (task.completed) count.done++;
    counts.set(task.dueDate, count);
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-1">
        <button aria-label="Previous month" onClick={() => select(localDay(date(1, -1)))}><ChevronLeft /></button>
        <h2 className="font-semibold">{current.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
        <button className="text-teal-700 text-sm" onClick={() => select(today)}>Today</button>
        <button aria-label="Next month" onClick={() => select(localDay(date(1, 1)))}><ChevronRight /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs sm:text-sm">
        {"Mo Tu We Th Fr Sa Su".split(" ").map(d => <span key={d} className="text-slate-500">{d}</span>)}
        {Array.from({ length: padding }, (_, i) => <span key={i} />)}
        {Array.from({ length: date(0, 1).getDate() }, (_, i) => {
          const day = localDay(date(i + 1));
          const count = counts.get(day);
          return (
            <button key={day} aria-pressed={day === selected} aria-label={day + ", " + (count?.total || 0) + " tasks"}
              onClick={() => select(day)}
              className={"flex flex-col items-center py-2 rounded-lg min-h-14 " +
                (day === selected ? "bg-teal-800 text-white" : count ? "bg-teal-50 text-teal-900" : "hover:bg-slate-100") +
                (day === today ? " ring-2 ring-inset ring-orange-400" : "")}>
              {i + 1}
              {count && <span className="text-[11px] font-bold">{count.done}/{count.total}</span>}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-500">Each date shows completed tasks / scheduled tasks. Orange marks today.</p>
    </div>
  );
}
