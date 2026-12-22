"use client";

import { useState } from "react";
import Link from "next/link";
import { changeTask, deleteTask, localDay, type Roadmap, type Task } from "@/lib/api";

export function TaskRow({ task, planId, caption, onUpdate }: {
  task: Task;
  planId: string;
  caption?: string;
  onUpdate: (plan: Roadmap) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(data: { dueDate?: string; completed?: boolean } | "delete") {
    setBusy(true);
    setError("");
    try {
      onUpdate(data === "delete" ? await deleteTask(planId, task._id) : await changeTask(planId, task._id, data));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const overdue = !task.completed && task.dueDate < localDay();
  return (
    <div className="text-left py-3 border-b border-slate-100 last:border-0">
      <label className="flex gap-3 items-start cursor-pointer">
        <input type="checkbox" className="mt-1 size-4 shrink-0 accent-teal-700" disabled={busy}
          checked={task.completed} onChange={e => save({ completed: e.target.checked })} />
        <span className={task.completed ? "text-slate-500 line-through" : "font-medium"}>{task.title}</span>
      </label>
      <div className="ml-7 mt-2 flex flex-wrap items-center gap-2 text-xs">
        {caption && <Link className="text-teal-700 hover:underline" href={"/roadmaps/" + planId}>{caption}</Link>}
        {overdue && <span className="text-orange-700">Overdue</span>}
        <input type="date" aria-label={"Due date for " + task.title} disabled={busy}
          className="rounded-md bg-slate-100 p-1 text-slate-700" value={task.dueDate}
          onChange={e => { if (e.target.value) save({ dueDate: e.target.value }); }} />
        <button type="button" className="text-red-700 hover:underline" disabled={busy}
          aria-label={"Delete " + task.title}
          onClick={() => {
            if (window.confirm("Delete this task permanently?\n\n" + task.title)) save("delete");
          }}>Delete</button>
        {busy && "Saving..."}
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </div>
  );
}
