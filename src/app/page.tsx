import { HeroSection } from "@/components/dashboard/HeroSection";
import { ChatInterface } from "@/components/ai-chat/ChatInterface";
import { PremiumCard } from "@/components/ui/PremiumCard";
import { CheckCircle2, TrendingUp, Clock, Zap } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="pb-24">
      <HeroSection />

      <section className="px-6 max-w-7xl mx-auto space-y-8 relative z-10">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Today's Overview</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <PremiumCard className="p-1">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 bg-teal-50 rounded-lg">
                <CheckCircle2 className="text-primary" size={24} />
              </div>
              <span className="text-xs font-semibold text-teal-600 bg-teal-50 px-2 py-1 rounded-full">+12%</span>
            </div>
            <h3 className="text-3xl font-bold text-slate-800">14</h3>
            <p className="text-sm text-slate-500 font-medium">Tasks Completed</p>
          </PremiumCard>
          
          <PremiumCard className="p-1">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 bg-orange-50 rounded-lg">
                <TrendingUp className="text-orange-500" size={24} />
              </div>
              <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-1 rounded-full">Top 5%</span>
            </div>
            <h3 className="text-3xl font-bold text-slate-800">92</h3>
            <p className="text-sm text-slate-500 font-medium">Productivity Score</p>
          </PremiumCard>

          <PremiumCard className="p-1">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Clock className="text-blue-500" size={24} />
              </div>
            </div>
            <h3 className="text-3xl font-bold text-slate-800">4h 20m</h3>
            <p className="text-sm text-slate-500 font-medium">Deep Work Time</p>
          </PremiumCard>

          <PremiumCard className="p-1">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 bg-purple-50 rounded-lg">
                <Zap className="text-purple-500" size={24} />
              </div>
            </div>
            <h3 className="text-3xl font-bold text-slate-800">7 Days</h3>
            <p className="text-sm text-slate-500 font-medium">Active Streak</p>
          </PremiumCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Active Goals & Roadmap</h2>
            <PremiumCard>
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-lg text-slate-800">Learn React & Next.js 15</h3>
                    <p className="text-sm text-slate-500">Milestone 2: App Router Deep Dive</p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-primary">45%</span>
                  </div>
                </div>
                <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                  <div className="bg-gradient-to-r from-primary to-secondary h-full rounded-full w-[45%]" />
                </div>
              </div>
            </PremiumCard>
          </div>
          
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">AI Assistant</h2>
            <ChatInterface />
          </div>
        </div>
      </section>
    </div>
  );
}
