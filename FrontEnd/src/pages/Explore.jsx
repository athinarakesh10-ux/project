import React, { useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent } from "../components/ui/Card";
import { Play, Sparkles, Brain, Clock, ChevronRight, Compass } from "lucide-react";

const COURSES = [
  { id: "ds101", title: "Data Structures", duration: "10 Weeks", level: "Intermediate", image: "purple", recommended: true },
  { id: "py101", title: "Python Programming", duration: "8 Weeks", level: "Beginner", image: "cyan", recommended: false },
  { id: "se101", title: "Software Engineering", duration: "12 Weeks", level: "Advanced", image: "green", recommended: true },
];

export default function Explore() {
  const [activeTab, setActiveTab] = useState("all");

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        
        {/* HEADER */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 bg-glass-base p-8 rounded-3xl border border-glass-border/50 shadow-sm relative overflow-hidden"
        >
          <div className="absolute top-0 right-[20%] w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="relative z-10">
            <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-500 to-cyan-400 tracking-tight flex items-center gap-3">
              <Compass className="w-8 h-8 text-brand-500" /> Explore Path
            </h1>
            <p className="text-lg text-text-muted mt-2 font-medium">Discover curated AI-driven content adapting to your learning style.</p>
          </div>
        </motion.div>

        {/* TOP SECTION: Featured AI Recommendation (12-Col span) */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="col-span-12"
        >
          <div className="group relative rounded-3xl bg-gradient-to-r from-brand-600 via-brand-500 to-cyan-500 p-[2px] shadow-2xl overflow-hidden hover:shadow-[0_0_30px_rgba(var(--brand-500),0.4)] transition-all duration-500">
            {/* Animated background glow */}
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            
            <div className="bg-panel-bg p-8 rounded-[22px] flex flex-col md:flex-row items-center justify-between gap-8 relative z-10 h-full">
              
              <div className="flex items-center gap-6 flex-1">
                <div className="p-4 bg-gradient-to-br from-brand-500 to-cyan-600 rounded-2xl shadow-lg shrink-0 group-hover:scale-110 transition-transform duration-500 relative overflow-hidden">
                  <div className="absolute inset-0 bg-white/20 animate-pulse" />
                  <Sparkles className="w-10 h-10 text-white relative z-10" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-brand-500 uppercase tracking-widest mb-1">AI Suggestion</h3>
                  <h2 className="text-3xl font-extrabold text-root-fg mb-2">Emotion AI Architecture</h2>
                  <p className="text-text-muted max-w-2xl text-base leading-relaxed font-medium">
                    Based on your high focus score yesterday during Neural Networks, we recommend tackling this intermediate course. It perfectly aligns with your current cognitive flow state!
                  </p>
                </div>
              </div>
              
              <Link to="/course/3/modules">
                <button className="shrink-0 flex items-center gap-3 bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-[0_0_20px_rgba(var(--brand-500),0.4)] hover:shadow-[0_0_30px_rgba(var(--brand-500),0.6)] hover:-translate-y-1">
                  <Play className="w-6 h-6 fill-white" /> Start Learning
                </button>
              </Link>
              
            </div>
          </div>
        </motion.div>

        {/* MIDDLE SECTION: Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-4 border-b border-glass-border pb-4 overflow-x-auto scrollbar-hide mt-4"
        >
          {["All Courses", "Recommended", "In Progress", "Completed"].map((tab, i) => (
            <button
               key={tab}
               onClick={() => setActiveTab(tab.toLowerCase())}
               className={`px-6 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${
                 activeTab === tab.toLowerCase() || (activeTab === "all" && i === 0)
                   ? "bg-brand-500/20 text-brand-500 border border-brand-500/50 shadow-inner"
                   : "text-text-muted hover:text-root-fg hover:bg-glass-hover hover:border-glass-border/50 border border-transparent"
               }`}
            >
              {tab}
            </button>
          ))}
        </motion.div>

        {/* MAIN SECTION: Course Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {COURSES.map((course, idx) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + (idx * 0.1) }}
            >
              <Link to={`/course/${course.id}/modules`}>
                <Card className="h-full flex flex-col justify-between group">
                  {/* Decorative Gradient Header */}
                  <div className={`h-40 w-full relative overflow-hidden`}>
                    <div className={`absolute inset-0 bg-gradient-to-br opacity-80 transition-transform duration-500 group-hover:scale-110 ${
                       course.image === "brand" ? "from-brand-600 to-brand-900" :
                       course.image === "purple" ? "from-purple-600 to-purple-900" :
                       course.image === "cyan" ? "from-cyan-600 to-cyan-900" :
                       course.image === "green" ? "from-emerald-600 to-emerald-900" : 
                       "from-orange-600 to-orange-900"
                    }`} />
                    <div className="absolute inset-0 bg-black/20" />
                  </div>

                  {/* Floating Icon */}
                  <div className="absolute top-32 left-8 p-4 rounded-2xl bg-panel-bg border border-glass-border shadow-xl group-hover:-translate-y-2 transition-transform duration-500 z-10 bg-clip-padding backdrop-filter backdrop-blur-xl">
                    <Brain className="w-8 h-8 text-brand-500 group-hover:text-cyan-400 transition-colors duration-500" />
                  </div>

                  {/* Recommended Badge */}
                  {course.recommended && (
                    <div className="absolute top-4 right-4 bg-black/40 text-white text-xs font-bold px-4 py-1.5 rounded-full backdrop-blur-md flex items-center gap-1.5 border border-white/10 shadow-lg">
                      <Sparkles className="w-4 h-4 text-brand-400" /> Recommended
                    </div>
                  )}

                  <CardContent className="pt-16 pb-8 px-8 flex-1 flex flex-col justify-between bg-glass-base relative z-0">
                    <div>
                      <h3 className="text-xl font-extrabold text-root-fg mb-3 group-hover:text-brand-500 transition-colors line-clamp-2 leading-tight">
                        {course.title}
                      </h3>
                      
                      <div className="flex items-center gap-5 text-sm font-semibold text-text-subtle">
                        <span className="flex items-center gap-2 bg-glass-hover px-3 py-1 rounded-lg border border-glass-border/30">
                          <Clock className="w-4 h-4 text-brand-500"/> {course.duration}
                        </span>
                        <span className="flex items-center gap-2 bg-glass-hover px-3 py-1 rounded-lg border border-glass-border/30">
                          <span className={`w-2.5 h-2.5 rounded-full ${
                            course.level === "Beginner" ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : 
                            course.level === "Intermediate" ? "bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.6)]" : 
                            "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"
                          }`} /> 
                          {course.level}
                        </span>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="mt-8 flex items-center justify-between border-t border-glass-border/50 pt-6">
                      <span className="text-sm font-bold text-brand-500 opacity-60 group-hover:opacity-100 transition-all duration-300 transform -translate-x-2 group-hover:translate-x-0">
                        Continue Learning
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-glass-hover border border-glass-border flex items-center justify-center group-hover:bg-brand-500 group-hover:border-brand-500 transition-all duration-300 shadow-sm group-hover:shadow-[0_0_15px_rgba(var(--brand-500),0.4)]">
                        <ChevronRight className="w-5 h-5 text-text-muted group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>

      </div>
    </DashboardLayout>
  );
}