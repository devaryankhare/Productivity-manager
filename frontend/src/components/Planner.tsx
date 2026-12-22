"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listRoadmaps, localDay, type Roadmap } from "@/lib/api";
import { TaskRow } from "./TaskRow";
import { MonthGrid } from "./MonthGrid";
import { ChatInterface } from "./ai-chat/ChatInterface";

const headings = {
  dashboard: "Your day", goals: "Goals", tasks: "Tasks", calendar: "Calendar", analytics: "Analytics",
};
const card = "rounded-2xl bg-white p-4 sm:p-6 shadow-sm border border-teal-100";
const percent = (done: number, total: number) => total ? Math.round(done * 100 / total) : 0;

export function Planner({ view }: { view: keyof typeof headings }) {
  const [plans, setPlans] = useState<Roadmap[]>([]);
  const [status, setStatus] = useState("Loading...");
  const [today, setToday] = useState("");
  const [date, select] = useState("");
  const [goal, setGoal] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    let active = true;
    const tick = () => setToday(localDay());
    tick();
    const timer = setInterval(tick, 30000);
    listRoadmaps().then(data => {
      if (active) { setPlans(data); setStatus(""); }
    }).catch(err => { if (active) setStatus(err.message); });
    return () => { active = false; clearInterval(timer); };
  }, []);

  const dashboard = view === "dashboard";
  if (status || !today) return (
    <div className="mx-auto max-w-3xl p-8 space-y-5">
      <h1 className="text-3xl font-bold">{headings[view]}</h1>
      <p role="status">{status}</p>
      {status !== "Loading..." && <Link href="/auth/login" className="text-teal-700 underline">Sign in</Link>}
    </div>
  );

  const selected = date || today;
  const visible = plans.filter(p => !goal || p._id === goal);
  const rows = visible.flatMap(plan => plan.milestones.flatMap(m =>
    m.tasks.map(task => ({ task, plan, milestone: m.title }))
  )).sort((a, b) => a.task.dueDate.localeCompare(b.task.dueDate));
  const done = rows.filter(r => r.task.completed).length;
  const activity = new Map<string, number>();
  for (const { task } of rows) {
    if (!task.completed || !task.completedAt) continue;
    const day = localDay(new Date(task.completedAt));
    activity.set(day, (activity.get(day) || 0) + 1);
  }
  const past = (n: number) => {
    const d = new Date(today + "T12:00");
    d.setDate(d.getDate() - n);
    return localDay(d);
  };
  let streak = 0;
  const offset = activity.has(today) ? 0 : 1;
  while (activity.has(past(streak + offset))) streak++;
  const week = Array.from({ length: 7 }, (_, i) => past(6 - i));
  const peak = Math.max(1, ...week.map(d => activity.get(d) || 0));
  const shown = rows.filter(({ task: t }) => {
    if (dashboard) return t.dueDate === today || (!t.completed && t.dueDate < today);
    if (view === "calendar") return t.dueDate === selected;
    if (filter === "Today") return t.dueDate === today;
    if (filter === "Overdue") return !t.completed && t.dueDate < today;
    if (filter === "Upcoming") return !t.completed && t.dueDate > today;
    if (filter === "Completed") return t.completed;
    return true;
  });
  const update = (plan: Roadmap) => setPlans(prev => prev.some(p => p._id === plan._id)
    ? prev.map(p => p._id === plan._id ? plan : p) : [plan, ...prev]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-8 py-8 space-y-6 [overflow-wrap:anywhere]">
      <header className="flex items-center flex-wrap justify-between gap-4">
        <div>
          <p className="text-teal-700 text-sm font-medium">{new Date(today + "T12:00").toLocaleDateString(undefined, { dateStyle: "full" })}</p>
          <h1 className="text-3xl font-bold">{headings[view]}</h1>
        </div>
        <Link className="rounded-xl bg-teal-800 text-white px-5 py-3" href="/goals/new">+ New goal</Link>
      </header>
      {!dashboard && view !== "goals" && (
        <select className="max-w-full bg-white rounded-lg border p-2" value={goal} aria-label="Filter by goal" onChange={e => setGoal(e.target.value)}>
          <option value="">All goals</option>
          {plans.map(p => <option key={p._id} value={p._id}>{p.goal || p.title}</option>)}
        </select>
      )}
      {(dashboard || view === "analytics") && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ["Completed today", activity.get(today) || 0],
            ["Tasks finished", done + " / " + rows.length],
            ["Overall progress", percent(done, rows.length) + "%"],
            ["Day streak", streak],
          ].map(([name, value]) => (
            <div className={card} key={name}>
              <p className="text-sm text-slate-500">{name}</p>
              <p className="mt-2 text-2xl font-bold text-teal-800">{value}</p>
            </div>
          ))}
        </div>
      )}
      {view === "analytics" && (
        <section className={card}>
          <h2 className="text-xl font-semibold">Tasks completed in the last 7 days</h2>
          <div className="flex gap-2 mt-6">
            {week.map(d => {
              const value = activity.get(d) || 0;
              return <div key={d} className="flex-1 text-xs text-center" title={d}>
                <div className="h-32 flex flex-col justify-end gap-1">
                  {value}
                  <div className="bg-teal-600 rounded-t-md" style={{ height: 2 + value / peak * 96 }} />
                </div>
                {new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short" })}
              </div>;
            })}
          </div>
          <p className="mt-4 text-xs text-slate-500">A streak counts consecutive days with completed tasks through today or yesterday. Reopening a task removes its completion.</p>
        </section>
      )}
      {(view === "goals" || view === "analytics") && (
        <div className="grid md:grid-cols-2 gap-4">
          {!visible.length && <p>Create a goal or save a plan from chat to start tracking.</p>}
          {visible.map(p => {
            const tasks = p.milestones.flatMap(m => m.tasks);
            const count = tasks.filter(t => t.completed).length;
            return <Link href={"/roadmaps/" + p._id} key={p._id} className={card + " space-y-3 hover:border-teal-500"}>
              <h2 className="text-xl font-semibold">{p.goal || p.title}</h2>
              <p className="text-sm text-slate-600">Started {p.startDate} | {p.timeframe} | {p.dailyCommitment}</p>
              <p>{p.summary}</p>
              <progress className="w-full accent-teal-700" value={count} max={tasks.length || 1} />
              <p className="text-sm font-medium text-teal-800">{count} of {tasks.length} tasks complete | View roadmap</p>
            </Link>;
          })}
        </div>
      )}
      {(dashboard || view === "calendar" || view === "tasks") && (
        <div className={view === "tasks" ? "" : "grid lg:grid-cols-2 gap-5 items-start"}>
          {view === "calendar" && <div className={card}><MonthGrid tasks={rows.map(r => r.task)} selected={selected} today={today} select={select} /></div>}
          <section className={card + " min-w-0"}>
            {view === "tasks" ? (
              <div className="flex flex-wrap gap-2 mb-3">
                {["All", "Today", "Overdue", "Upcoming", "Completed"].map(f =>
                  <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}
                    className={"px-3 py-2 rounded-lg text-sm " + (filter === f ? "bg-teal-800 text-white" : "bg-slate-100")}>{f}</button>)}
              </div>
            ) : <h2 className="font-semibold text-xl">{dashboard ? "Today & overdue" : selected}</h2>}
            {!shown.length && <p className="text-slate-500 my-4">No tasks here yet.</p>}
            {shown.map(({ plan, milestone, task }) => <TaskRow key={task._id} task={task} planId={plan._id} caption={plan.title + " / " + milestone} onUpdate={update} />)}
            {dashboard && <Link className="text-teal-700 underline" href="/tasks">View all tasks</Link>}
          </section>
          {dashboard && <div id="assistant" className="min-w-0"><ChatInterface onUpdate={update} saved={plans.map(p => p._id)} /></div>}
        </div>
      )}
    </div>
  );
}
