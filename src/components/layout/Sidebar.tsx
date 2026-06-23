"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Target, 
  Map, 
  CheckSquare, 
  Calendar, 
  BarChart3, 
  Bot, 
  Settings,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { motion } from "framer-motion";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Roadmaps", href: "/roadmaps", icon: Map },
  { name: "Tasks", href: "/tasks", icon: CheckSquare },
  { name: "Calendar", href: "/calendar", icon: Calendar },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "AI Assistant", href: "/ai-assistant", icon: Bot },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <motion.aside 
      initial={false}
      animate={{ width: isCollapsed ? 80 : 260 }}
      className="h-screen sticky top-0 border-r border-teal-100/50 bg-white/40 backdrop-blur-xl flex flex-col z-40 transition-all duration-300"
    >
      <div className="p-6 flex items-center justify-between">
        {!isCollapsed && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="font-bold text-2xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
          >
            LifeOS AI
          </motion.div>
        )}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-lg hover:bg-teal-50 text-teal-700 transition-colors ml-auto"
        >
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          
          return (
            <Link key={item.name} href={item.href}>
              <div
                className={cn(
                  "flex items-center px-3 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden",
                  isActive 
                    ? "text-white shadow-md shadow-teal-500/20" 
                    : "text-slate-600 hover:bg-teal-50 hover:text-primary"
                )}
              >
                {isActive && (
                  <motion.div 
                    layoutId="sidebar-active"
                    className="absolute inset-0 bg-gradient-to-r from-primary to-secondary z-0"
                  />
                )}
                <Icon size={22} className={cn("relative z-10 min-w-[22px]", isActive ? "text-white" : "group-hover:text-primary")} />
                {!isCollapsed && (
                  <span className="relative z-10 ml-3 font-medium whitespace-nowrap">
                    {item.name}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mt-auto">
        <Link href="/settings">
          <div className="flex items-center px-3 py-3 rounded-xl text-slate-600 hover:bg-teal-50 hover:text-primary transition-colors group">
            <Settings size={22} className="min-w-[22px] group-hover:rotate-45 transition-transform duration-300" />
            {!isCollapsed && <span className="ml-3 font-medium">Settings</span>}
          </div>
        </Link>
      </div>
    </motion.aside>
  );
}
