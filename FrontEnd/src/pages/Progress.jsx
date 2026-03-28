import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { motion as Motion } from "framer-motion";
import { Card, CardContent } from "../components/ui/Card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis,
  Cell,
} from "recharts";
import {
  Award,
  Flame,
  Zap,
  CheckCircle,
  TrendingUp,
  BarChart3,
  Activity,
  Loader2,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { learningApi } from "../services/api";

export default function Progress() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    gamification: { points: 0, streak: 0 },
    performanceData: [],
    emotionImpactData: [],
    emotionTimeline: [],
  });

  useEffect(() => {
    const fetchProgress = async () => {
      if (user && user._id) {
        try {
          const res = await learningApi.getProgress(user._id);
          setData(res);
        } catch (err) {
          console.error("Failed to fetch progress", err);
        } finally {
          setLoading(false);
        }
      } else if (user && user.id) {
        // Fallback for different user object structures
        try {
          const res = await learningApi.getProgress(user.id);
          setData(res);
        } catch (err) {
          console.error("Failed to fetch progress", err);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchProgress();
  }, [user]);

  const { performanceData, emotionImpactData, emotionTimeline, gamification } =
    data;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center p-20">
          <Loader2 className="w-12 h-12 animate-spin text-brand-500" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        {/* HEADER */}
        <Motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 bg-glass-base p-8 rounded-3xl border border-glass-border/50 shadow-sm relative overflow-hidden"
        >
          <div className="absolute top-0 right-[10%] w-64 h-64 bg-brand-500/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="relative z-10">
            <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-cyan-500 tracking-tight flex items-center gap-3">
              <BarChart3 className="w-8 h-8 text-brand-500" /> Progress Tracking
            </h1>
            <p className="text-lg text-text-muted mt-2 font-medium">
              Analyze your long-term learning patterns and emotion-based
              performance.
            </p>
          </div>
        </Motion.div>

        {/* 12-COL GRID LAYOUT */}
        <div className="grid grid-cols-12 gap-8">
          {/* LEFT SIDE (Summary Metrics & Impact) - 4 COLS */}
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
            {/* Gamification Stats */}
            <div className="grid grid-cols-2 gap-4">
              <Motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 }}
              >
                <Card className="h-full">
                  <CardContent className="p-5 flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/30 mb-3 hover:scale-110 transition-transform">
                      <Award className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-3xl font-black text-root-fg tracking-tight">
                      {gamification.points}
                    </h3>
                    <p className="text-[10px] font-bold text-text-subtle uppercase tracking-widest mt-1">
                      Total Points
                    </p>
                  </CardContent>
                </Card>
              </Motion.div>

              <Motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="h-full">
                  <CardContent className="p-5 flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center shadow-lg shadow-red-500/20 mb-3 hover:scale-110 transition-transform">
                      <Flame className="w-6 h-6 text-red-500 drop-shadow-md" />
                    </div>
                    <h3 className="text-3xl font-black text-root-fg tracking-tight">
                      {gamification.streak} <span className="text-lg">🔥</span>
                    </h3>
                    <p className="text-[10px] font-bold text-text-subtle uppercase tracking-widest mt-1">
                      Day Streak
                    </p>
                  </CardContent>
                </Card>
              </Motion.div>
            </div>

            {/* Emotion Impact Radar/Bar Hybrid */}
            <Motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex-1"
            >
              <Card className="h-full flex flex-col p-6 relative overflow-hidden">
                <div className="absolute top-[-20%] right-[-20%] w-32 h-32 bg-purple-500/20 blur-[50px] rounded-full pointer-events-none" />
                <h3 className="text-lg font-bold text-root-fg mb-4 flex items-center gap-2 relative z-10">
                  <TrendingUp className="text-purple-500 w-5 h-5" /> Emotion
                  Impact
                </h3>
                <div className="flex-1 min-h-[250px] relative z-10">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={emotionImpactData}
                      layout="vertical"
                      margin={{ top: 0, right: 0, left: 10, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke="var(--glass-border)"
                        opacity={0.3}
                      />
                      <XAxis
                        type="number"
                        domain={[0, 100]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "var(--text-subtle)", fontSize: 11 }}
                      />
                      <YAxis
                        dataKey="emotion"
                        type="category"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "var(--text-root-fg)",
                          fontWeight: 600,
                          fontSize: 12,
                        }}
                        width={70}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--glass-hover)" }}
                        contentStyle={{
                          backgroundColor: "rgba(var(--panel-bg-rgb), 0.9)",
                          backdropFilter: "blur(10px)",
                          border: "1px solid var(--glass-border)",
                          borderRadius: "12px",
                        }}
                      />
                      <Bar dataKey="performance" radius={[0, 6, 6, 0]}>
                        {emotionImpactData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              entry.performance > 80
                                ? "var(--brand-500)"
                                : entry.performance > 50
                                  ? "var(--cyan-500)"
                                  : "#f97316"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Motion.div>
          </div>

          {/* RIGHT SIDE (Large Charts) - 8 COLS */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-8">
            {/* Weekly Activity */}
            <Motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="h-96"
            >
              <Card className="h-full flex flex-col p-8 bg-gradient-to-br from-glass-base to-transparent relative">
                <div className="absolute bottom-0 right-0 w-64 h-64 bg-brand-500/10 blur-[80px] rounded-full pointer-events-none" />
                <div className="flex justify-between items-center mb-6 relative z-10">
                  <div>
                    <h3 className="text-xl font-extrabold text-root-fg">
                      Daily Learning Activity
                    </h3>
                    <p className="text-sm text-text-muted mt-1 font-medium">
                      Your topic completion rates mapping to focus scoring
                    </p>
                  </div>
                </div>
                <div className="flex-1 min-h-[200px] relative z-10">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={performanceData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="lineGlow"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="var(--brand-500)"
                            stopOpacity={1}
                          />
                          <stop
                            offset="95%"
                            stopColor="var(--cyan-500)"
                            stopOpacity={1}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="4 4"
                        vertical={false}
                        stroke="var(--glass-border)"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        stroke="var(--text-subtle)"
                        tick={{ fontSize: 13, fontWeight: 600 }}
                        dy={10}
                      />
                      <YAxis
                        yAxisId="left"
                        axisLine={false}
                        tickLine={false}
                        stroke="var(--text-subtle)"
                        tick={{ fontSize: 13, fontWeight: 500 }}
                        dx={-10}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        axisLine={false}
                        tickLine={false}
                        stroke="var(--text-subtle)"
                        tick={{ fontSize: 13, fontWeight: 500 }}
                        dx={10}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "rgba(var(--panel-bg-rgb), 0.95)",
                          backdropFilter: "blur(10px)",
                          border: "1px solid var(--glass-border)",
                          borderRadius: "16px",
                          color: "var(--root-fg)",
                          boxShadow:
                            "0 10px 40px -10px rgba(var(--brand-500), 0.3)",
                        }}
                      />
                      <Legend
                        iconType="circle"
                        wrapperStyle={{ paddingTop: "15px", fontWeight: 600 }}
                      />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="focus"
                        name="Focus Score"
                        stroke="url(#lineGlow)"
                        strokeWidth={5}
                        dot={{
                          r: 6,
                          fill: "var(--panel-bg)",
                          strokeWidth: 3,
                          stroke: "var(--brand-500)",
                        }}
                        activeDot={{ r: 8, className: "animate-ping" }}
                      />
                      <Bar
                        yAxisId="right"
                        dataKey="completed"
                        name="Topics Completed"
                        fill="var(--glass-border)"
                        radius={[4, 4, 0, 0]}
                        opacity={0.6}
                        barSize={20}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Motion.div>

            {/* Deep Emotion Timeline */}
            <Motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="h-72"
            >
              <Card className="h-full p-8 flex flex-col">
                <div>
                  <h3 className="text-xl font-extrabold text-root-fg flex items-center gap-2">
                    <Activity className="w-5 h-5 text-cyan-500" /> Granular
                    Emotion Timeline
                  </h3>
                  <p className="text-sm text-text-muted mt-1 mb-6 font-medium">
                    Scatter plot of detailed affective states throughout
                    learning blocks
                  </p>
                </div>
                <div className="flex-1 min-h-[150px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart
                      margin={{ top: 0, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        opacity={0.2}
                        stroke="var(--glass-border)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="time"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "var(--text-subtle)" }}
                        dy={10}
                      />
                      <YAxis
                        dataKey="score"
                        domain={[0, 100]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "var(--text-subtle)" }}
                        dx={-10}
                      />
                      <ZAxis dataKey="emotion" />
                      <Tooltip
                        cursor={{ strokeDasharray: "3 3" }}
                        contentStyle={{
                          backgroundColor: "rgba(var(--panel-bg-rgb), 0.9)",
                          backdropFilter: "blur(10px)",
                          borderRadius: "12px",
                          border: "1px solid var(--glass-border)",
                        }}
                      />
                      <Scatter data={emotionTimeline} fill="var(--cyan-500)">
                        {emotionTimeline.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              entry.emotion === "Focused"
                                ? "var(--brand-500)"
                                : entry.emotion === "Bored"
                                  ? "#ef4444"
                                  : "var(--text-subtle)"
                            }
                            className="hover:scale-150 transition-transform origin-center cursor-pointer"
                          />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Motion.div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
