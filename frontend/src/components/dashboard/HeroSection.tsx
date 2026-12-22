"use client";

import { motion } from "framer-motion";
import { PremiumCard } from "@/components/ui/PremiumCard";
import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

export function HeroSection() {
  return (
    <section className="relative py-20 px-6 max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
      <div className="flex-1 space-y-8 z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur-md border border-teal-100 text-teal-800 font-medium text-sm mb-6">
            <Sparkles size={16} className="text-secondary" />
            <span>LangGraph Agent Architecture</span>
          </div>
          <h1 className="text-5xl lg:text-7xl font-bold leading-tight text-slate-900 tracking-tight">
            Your Goals, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-[#FFB073]">
              Executed Automatically.
            </span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed">
            LifeOS AI is your personal productivity operating system. Our multi-agent supervisor 
            creates roadmaps, schedules your week, and ranks priorities so you can focus on doing the work.
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-wrap gap-4"
        >
          <Link href="/goals/new">
            <button className="px-8 py-4 bg-primary text-white rounded-2xl font-semibold shadow-xl shadow-teal-500/20 hover:bg-teal-800 hover:-translate-y-1 transition-all flex items-center gap-2 cursor-pointer">
              Start Your First Goal <ArrowRight size={20} />
            </button>
          </Link>
          <Link href="/roadmaps" className="px-8 py-4 bg-white text-slate-800 rounded-2xl font-semibold shadow-lg hover:bg-slate-50 hover:-translate-y-1 transition-all">
            View Roadmaps
          </Link>
        </motion.div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="flex-1 w-full max-w-lg relative z-10"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-primary to-accent opacity-20 blur-3xl rounded-full" />
        <PremiumCard className="relative overflow-visible" glowOnHover={false}>
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                Supervisor Agent Active
              </h3>
              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md">Just now</span>
            </div>
            
            <div className="space-y-3 pt-2">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-sm text-slate-600"><span className="font-medium text-primary">Planning Agent:</span> Roadmap created for &quot;Learn React in 2 months&quot;.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 ml-4">
                <p className="text-sm text-slate-600"><span className="font-medium text-secondary">Scheduling Agent:</span> Allocated 2 hours daily from 6 PM - 8 PM.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 ml-8">
                <p className="text-sm text-slate-600"><span className="font-medium text-teal-600">Priority Agent:</span> Added &quot;React Fundamentals&quot; to Today&apos;s Tasks.</p>
              </div>
            </div>
          </div>
        </PremiumCard>
      </motion.div>
    </section>
  );
}
