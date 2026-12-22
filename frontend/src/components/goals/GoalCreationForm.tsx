"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { PremiumCard } from "@/components/ui/PremiumCard";
import { ArrowRight, Loader2, Target, CalendarDays, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { generateGoal } from "@/lib/api";

export function GoalCreationForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    monthGoal: "",
    weekdays: [1, 2, 3, 4, 5, 6, 0],
    dailyGoal: "",
    timeframe: "1 month" as "1 week" | "1 month" | "3 months" | "6 months",
  });

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const data = await generateGoal(formData);
      router.push(`/roadmaps/${data._id || data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate roadmap. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full relative z-10">
      <PremiumCard className="p-4" glowOnHover={false}>
        <div className="space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold text-slate-800">What&apos;s your next big goal?</h2>
            <p className="text-slate-500">Our Supervisor Agent will design a custom roadmap for you.</p>
          </div>

          <div className="space-y-6">
            {step >= 1 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <Target className="text-primary" size={20} />
                  Primary Goal
                </label>
                <input
                  type="text"
                  placeholder="e.g. Learn React and Next.js"
                  className="w-full px-4 py-3 rounded-xl border border-teal-100 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-700"
                  value={formData.monthGoal}
                  onChange={(e) => setFormData({ ...formData, monthGoal: e.target.value })}
                  disabled={isSubmitting}
                />
              </motion.div>
            )}

            {step >= 2 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <CalendarDays className="text-secondary" size={20} />
                  Daily Commitment (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Code for 2 hours daily"
                  className="w-full px-4 py-3 rounded-xl border border-teal-100 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-700"
                  value={formData.dailyGoal}
                  onChange={(e) => setFormData({ ...formData, dailyGoal: e.target.value })}
                  disabled={isSubmitting}
                />
              </motion.div>
            )}

            {step >= 3 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <Clock className="text-orange-400" size={20} />
                  Timeframe
                </label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-teal-100 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-700 appearance-none cursor-pointer"
                  value={formData.timeframe}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      timeframe: e.target.value as typeof formData.timeframe,
                    })
                  }
                  disabled={isSubmitting}
                >
                  <option value="1 week">1 Week</option>
                  <option value="1 month">1 Month</option>
                  <option value="3 months">3 Months</option>
                  <option value="6 months">6 Months</option>
                </select>
                <fieldset disabled={isSubmitting} className="space-y-2">
                  <legend className="font-semibold">Available days each week</legend>
                  <div className="flex gap-2 flex-wrap">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => {
                      const day = (i + 1) % 7;
                      const enabled = formData.weekdays.includes(day);
                      return (
                        <button key={label} type="button" aria-pressed={enabled}
                          onClick={() => setFormData({ ...formData, weekdays: enabled
                            ? formData.weekdays.filter(d => d !== day) : [...formData.weekdays, day] })}
                          className={"rounded-xl px-3 py-2 text-sm font-medium " +
                            (enabled ? "bg-teal-800 text-white" : "bg-slate-100 text-slate-600")}>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-sm text-slate-500">Select at least one day. The scheduler also considers your other open tasks.</p>
                </fieldset>
              </motion.div>
            )}
          </div>

          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-sm text-red-500 bg-red-50 border border-red-100 px-4 py-3 rounded-xl"
            >
              {error}
            </motion.p>
          )}

          <div className="pt-4 flex justify-end">
            {step < 3 ? (
              <button
                onClick={() => formData.monthGoal && setStep(step + 1)}
                disabled={!formData.monthGoal}
                className="px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold hover:bg-slate-200 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                Next <ArrowRight size={18} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || !formData.weekdays.length || !formData.monthGoal}
                className="px-8 py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-xl font-semibold shadow-lg shadow-teal-500/30 hover:shadow-teal-500/50 hover:-translate-y-0.5 transition-all flex items-center gap-2 disabled:opacity-70 disabled:hover:translate-y-0 cursor-pointer"
              >
                {isSubmitting ? (
                  <><Loader2 size={18} className="animate-spin" /> Planning and scheduling...</>
                ) : (
                  <>Generate Plan <ArrowRight size={18} /></>
                )}
              </button>
            )}
          </div>
        </div>
      </PremiumCard>
    </div>
  );
}
