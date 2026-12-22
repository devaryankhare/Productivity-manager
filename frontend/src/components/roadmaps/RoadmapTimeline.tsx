"use client";

import { TaskRow } from "@/components/TaskRow";
import { useState, useEffect } from "react";
import { PremiumCard } from "@/components/ui/PremiumCard";
import { CheckCircle2, Circle, AlertCircle, Calendar } from "lucide-react";
import { motion } from "framer-motion";
import { getRoadmap, type Roadmap } from "@/lib/api";

export function RoadmapTimeline({ roadmapId }: { roadmapId: string }) {
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchRoadmap() {
      try {
        const data = await getRoadmap(roadmapId);
        setRoadmap(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load roadmap.");
        console.error("Error fetching roadmap:", err);
      }
    }
    fetchRoadmap();
  }, [roadmapId]);

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 bg-red-50 border border-red-100 rounded-2xl">
        {error}
      </div>
    );
  }

  if (!roadmap) {
    return <div className="p-8 text-center text-slate-500 animate-pulse">Loading roadmap data...</div>;
  }

  const weeks = new Map<string, Roadmap["milestones"][number]["tasks"]>();
  const tasks = roadmap.milestones.flatMap(m => m.tasks)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  for (const task of tasks) {
    const date = new Date(task.dueDate);
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    const monday = date.toISOString().slice(0, 10);
    const group = weeks.get(monday) || [];
    group.push(task);
    weeks.set(monday, group);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 relative z-10">
      <PremiumCard glowOnHover={false}>
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-100 text-teal-700 text-sm font-medium">
            <Calendar size={16} />
            {roadmap.timeframe} Plan
          </div>
          <h1 className="text-3xl font-bold text-slate-800">{roadmap.title}</h1>
          <p className="text-slate-600 leading-relaxed">{roadmap.summary}</p>
          {roadmap.dailyCommitment !== "Flexible" && (
            <div className="pt-2">
              <span className="font-semibold text-slate-700">Daily Commitment: </span>
              <span className="text-slate-600">{roadmap.dailyCommitment}</span>
            </div>
          )}
        </div>
      </PremiumCard>

      <section className="rounded-2xl border border-teal-100 bg-white p-5 space-y-3">
        <h2 className="font-bold text-xl">Weekly schedule</h2>
        {Array.from(weeks, ([monday, items], index) => (
          <details key={monday} open={index === 0} className="rounded-xl bg-slate-50 px-4 py-3">
            <summary className="cursor-pointer font-medium text-teal-800">
              Week of {monday} ({items.filter(t => t.completed).length}/{items.length} complete)
            </summary>
            {items.map(task => (
              <div key={task._id} className="flex items-start gap-3 mt-3 text-sm">
                <time dateTime={task.dueDate} className="shrink-0 font-medium text-slate-600">
                  {new Date(task.dueDate + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                </time>
                <span className={task.completed ? "line-through text-slate-500" : ""}>{task.title}</span>
              </div>
            ))}
          </details>
        ))}
      </section>

      <div className="relative pl-6 md:pl-0 pt-8">
        {/* Timeline Line */}
        <div className="absolute left-[39px] md:left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-secondary to-accent md:-translate-x-1/2 rounded-full opacity-30" />

        <div className="space-y-12">
          {roadmap.milestones.map((milestone, index: number) => {
            const isEven = index % 2 === 0;
            return (
              <div key={milestone.id} className={`relative flex flex-col md:flex-row items-center ${isEven ? "md:flex-row-reverse" : ""}`}>

                {/* Timeline Dot */}
                <div className="absolute left-[15px] md:left-1/2 w-12 h-12 rounded-full bg-white border-4 border-primary shadow-lg shadow-teal-500/20 md:-translate-x-1/2 flex items-center justify-center z-10">
                  {milestone.status === "completed" ? (
                    <CheckCircle2 className="text-primary" size={24} />
                  ) : milestone.status === "in_progress" ? (
                    <AlertCircle className="text-orange-500" size={24} />
                  ) : (
                    <Circle className="text-slate-300" size={24} />
                  )}
                </div>

                {/* Content Card */}
                <div className="w-full md:w-1/2 pl-20 md:pl-0">
                  <div className={`md:px-12 py-2 ${isEven ? "md:text-right" : "md:text-left"}`}>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 ${milestone.status === "in_progress" ? "ring-2 ring-primary/20" : ""}`}
                    >
                      <h3 className="text-xl font-bold text-slate-800 mb-4">{milestone.title}</h3>
                      <div className="space-y-3">
                        {milestone.tasks.map((task) => (
                          <TaskRow key={task._id} task={task} planId={roadmap._id} onUpdate={setRoadmap} />
                        ))}
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
