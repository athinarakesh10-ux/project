import React from "react";
import DashboardLayout from "../components/DashboardLayout";
import { motion as Motion } from "framer-motion";
import { Card, CardContent } from "../components/ui/Card";
import {
  Zap,
  Clock,
  BrainCircuit,
  PlayCircle,
  TrendingUp,
  Sparkles,
  Activity,
} from "lucide-react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { dashboardApi } from "../services/api";

function FocusRing({ score }) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center group overflow-hidden p-6">
      {/* Decorative Glow */}
      <div className="absolute inset-0 bg-brand-500/10 blur-[40px] rounded-full group-hover:bg-brand-500/20 transition-colors duration-500" />
      <svg className="transform -rotate-90 w-48 h-48 relative z-10">
        <circle
          cx="96"
          cy="96"
          r="60"
          stroke="currentColor"
          strokeWidth="12"
          fill="transparent"
          className="text-glass-border/30"
        />
        <Motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          cx="96"
          cy="96"
          r="60"
          stroke="currentColor"
          strokeWidth="12"
          fill="transparent"
          strokeDasharray={circumference}
          className="text-brand-500 drop-shadow-[0_0_15px_rgba(var(--brand-500),0.7)] transition-all duration-300"
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute flex flex-col items-center z-10">
        <Motion.span
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
          className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-br from-brand-400 to-cyan-400 drop-shadow-sm"
        >
          {score}
        </Motion.span>
        <span className="text-xs text-text-subtle font-bold uppercase tracking-[0.2em] mt-1">
          Focus
        </span>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  const [userInfo, setUserInfo] = React.useState(null);
  const [stats, setStats] = React.useState(null);
  const [emotionLogs, setEmotionLogs] = React.useState([]);
  const [currentEmotion, setCurrentEmotion] = React.useState(null);
  const [recommendation, setRecommendation] = React.useState(null);

  React.useEffect(() => {
    let cancelled = false;

    const userId = user?._id || user?.id;
    if (!userId) return;

    // Debug: confirm correct user id used for all dashboard calls.
    console.log("User ID (dashboard):", userId);
    console.log("Auth user object:", user);

    const fetchAll = async () => {
      try {
        if (!cancelled) setError(null);

        const [u, s, logsRes, cur, rec] = await Promise.all([
          dashboardApi.getUser(userId),
          dashboardApi.getStats(userId),
          dashboardApi.getEmotionLogs(userId),
          dashboardApi.getCurrentEmotion(userId),
          dashboardApi.getRecommended(userId),
        ]);

        if (cancelled) return;
        setUserInfo(u);
        setStats(s);
        setEmotionLogs(logsRes?.logs || []);
        setCurrentEmotion(cur);
        setRecommendation(rec);
        setLoading(false);
      } catch {
        if (cancelled) return;
        setError("Failed to load dashboard data");
        setLoading(false);
      }
    };

    setLoading(true);
    fetchAll();
    const interval = setInterval(fetchAll, 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user]);

  const metrics = {
    name: userInfo?.name || user?.name || "",
    emotion: currentEmotion?.emotion || "neutral",
    focusLive: currentEmotion?.focusLevel ?? stats?.focusScoreLive ?? 0,
    focusScore: stats?.focusScore ?? 0,
    timeSpent: stats?.timeSpent ?? 0,
    streak: stats?.streak ?? 0,
    topics: stats?.topicsMastered ?? 0,
  };

  const chartData = (emotionLogs || [])
    .filter(
      (l) =>
        typeof l.focusLevel === "number" || typeof l.focusLevel === "string",
    )
    .map((l) => ({
      time: l.time || "",
      focus: Number(l.focusLevel) || 0,
    }));

  const insights = (() => {
    const focus = Number(metrics.focusLive || metrics.focusScore || 0);
    if (!stats && !currentEmotion) return [];
    if (focus < 45) {
      return [
        {
          title: "Take a short break",
          description:
            "Your focus is trending low. A 5-minute break can restore attention and improve retention.",
          icon: <Clock />,
          accent: "orange",
        },
        {
          title: "Switch to a recap lesson",
          description:
            "Consider a shorter recap video before continuing with harder topics.",
          icon: <BrainCircuit />,
          accent: "cyan",
        },
      ];
    }
    if (focus >= 75) {
      return [
        {
          title: "Try an advanced lesson",
          description:
            "Your focus is high. This is a great time to tackle more challenging content.",
          icon: <TrendingUp />,
          accent: "green",
        },
        {
          title: "Lock in with practice",
          description:
            "Follow up with practice problems to reinforce what you just learned.",
          icon: <Sparkles />,
          accent: "brand",
        },
      ];
    }
    return [
      {
        title: "Keep momentum",
        description:
          "You’re in a steady state. Continue with the next lesson to build consistency.",
        icon: <Zap />,
        accent: "brand",
      },
      {
        title: "Add small checkpoints",
        description:
          "Pause every 10 minutes to summarize key points for better recall.",
        icon: <Activity />,
        accent: "cyan",
      },
    ];
  })();

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 w-full pb-10">
        {/* TOP SECTION: Header & Actions */}
        <Motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 bg-glass-base p-8 rounded-3xl border border-glass-border/50 shadow-sm relative overflow-hidden"
        >
          {/* Subtle decoration inside header */}
          <div className="absolute top-0 right-[-10%] w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full pointer-events-none" />

          <div className="relative z-10">
            <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-root-fg to-text-muted tracking-tight">
              Welcome back, {metrics.name?.split(" ")[0] || "Student"}
            </h1>
            <div className="text-lg text-text-muted mt-2 max-w-xl font-medium">
              Live State:{" "}
              <span className="text-brand-500 font-bold capitalize">
                {metrics.emotion}
              </span>{" "}
              | Focus:{" "}
              <span className="text-cyan-500 font-bold">
                {metrics.focusLive}%
              </span>
              {recommendation?.suggestion ? (
                <p className="mt-1">{recommendation.suggestion}</p>
              ) : null}
            </div>
          </div>
          <button
            onClick={() => navigate("/courses")}
            className="relative z-10 flex items-center gap-3 bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-white px-6 py-3.5 rounded-2xl font-bold transition-all shadow-[0_0_20px_rgba(var(--brand-500),0.3)] hover:shadow-[0_0_30px_rgba(var(--brand-500),0.5)] hover:-translate-y-1"
          >
            <PlayCircle className="w-6 h-6" /> Resume Learning
          </button>
        </Motion.div>

        {/* MIDDLE SECTION: Secondary Metrics (12-col grid) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: "Today's Focus",
              value: `${metrics.focusScore}%`,
              sub: "From stats",
              icon: <TrendingUp />,
              color: "text-green-500",
              bg: "bg-green-500/10",
            },
            {
              title: "Time Spent",
              value: `${metrics.timeSpent}m`,
              sub: "Tracked",
              icon: <Clock />,
              color: "text-cyan-500",
              bg: "bg-cyan-500/10",
            },
            {
              title: "Current Streak",
              value: `${metrics.streak} Days`,
              sub: "Keep it up",
              icon: <Zap />,
              color: "text-orange-500",
              bg: "bg-orange-500/10",
            },
            {
              title: "Topics Mastered",
              value: `${metrics.topics}`,
              sub: "Total mastered",
              icon: <BrainCircuit />,
              color: "text-brand-500",
              bg: "bg-brand-500/10",
            },
          ].map((metric, i) => (
            <Motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card>
                <CardContent className="p-6 flex items-start justify-between">
                  <div className="flex flex-col gap-1">
                    <p className="text-xs text-text-subtle font-bold uppercase tracking-wider">
                      {metric.title}
                    </p>
                    <div className="flex items-baseline gap-2 mt-2">
                      <h3 className="text-3xl font-black text-root-fg tracking-tight">
                        {metric.value}
                      </h3>
                    </div>
                    <span
                      className={`text-xs font-semibold ${metric.color} mt-1`}
                    >
                      {metric.sub}
                    </span>
                  </div>
                  <div
                    className={`w-14 h-14 rounded-2xl ${metric.bg} flex items-center justify-center ${metric.color} ring-1 ring-inset ${metric.color.replace("text-", "ring-").replace("500", "500/30")} shadow-inner`}
                  >
                    {React.cloneElement(metric.icon, {
                      className: "w-7 h-7 drop-shadow-sm",
                    })}
                  </div>
                </CardContent>
              </Card>
            </Motion.div>
          ))}
        </div>

        {/* MAIN SECTION: Graphs & Primary Metrics (Asymmetric Layout 12-col) */}
        <div className="grid grid-cols-12 gap-8 min-h-[400px]">
          {/* Timeline Chart (70% width -> col-span-8) */}
          <Motion.div
            className="col-span-12 lg:col-span-8 h-full"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="h-full flex flex-col p-8">
              <div className="flex justify-between items-center mb-8 shrink-0">
                <div>
                  <h3 className="text-xl font-extrabold text-root-fg flex items-center gap-2">
                    <Activity className="text-brand-500 w-5 h-5" /> Cognitive
                    Flow Timeline
                  </h3>
                  <p className="text-sm text-text-muted mt-1 font-medium">
                    Tracking engagement levels driven by live emotion mapping
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold text-text-subtle">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-brand-500 shadow-[0_0_8px_rgba(var(--brand-500),0.6)]" />{" "}
                    Focus
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.6)]" />{" "}
                    Emotion
                  </div>
                </div>
              </div>
              <div className="flex-1 w-full relative min-h-[300px]">
                {loading ? (
                  <div className="h-full flex items-center justify-center text-text-muted font-semibold">
                    Loading chart…
                  </div>
                ) : error ? (
                  <div className="h-full flex items-center justify-center text-red-500 font-semibold">
                    {error}
                  </div>
                ) : chartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-text-muted font-semibold">
                    No emotion logs yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={chartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="colorFocus"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="var(--brand-500)"
                            stopOpacity={0.6}
                          />
                          <stop
                            offset="100%"
                            stopColor="var(--brand-500)"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="4 4"
                        stroke="var(--glass-border)"
                        vertical={false}
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="time"
                        stroke="var(--text-subtle)"
                        tick={{
                          fill: "var(--text-subtle)",
                          fontSize: 13,
                          fontWeight: 500,
                        }}
                        axisLine={false}
                        tickLine={false}
                        dy={10}
                      />
                      <YAxis
                        stroke="var(--text-subtle)"
                        tick={{
                          fill: "var(--text-subtle)",
                          fontSize: 13,
                          fontWeight: 500,
                        }}
                        axisLine={false}
                        tickLine={false}
                        dx={-10}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "rgba(var(--panel-bg-rgb), 0.9)",
                          backdropFilter: "blur(10px)",
                          borderColor: "var(--glass-border)",
                          borderRadius: "16px",
                          boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                        }}
                        itemStyle={{
                          color: "var(--root-fg)",
                          fontWeight: "bold",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="focus"
                        stroke="var(--brand-500)"
                        strokeWidth={4}
                        fillOpacity={1}
                        fill="url(#colorFocus)"
                        activeDot={{
                          r: 6,
                          strokeWidth: 0,
                          fill: "var(--brand-500)",
                          className: "animate-ping",
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </Motion.div>

          {/* Right sidebar Focus Score (30% width -> col-span-4) */}
          <Motion.div
            className="col-span-12 lg:col-span-4 h-full"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="h-full flex flex-col justify-between p-8 relative overflow-hidden group">
              {/* Dynamic Aura */}
              <div className="absolute top-[-20%] right-[-20%] w-64 h-64 bg-brand-500/20 blur-[80px] rounded-full group-hover:bg-brand-500/30 transition-colors duration-700" />

              <div className="relative z-10 text-center flex flex-col items-center flex-1 justify-center">
                <h3 className="text-xl font-extrabold text-root-fg mb-6">
                  Real-Time State
                </h3>
                <FocusRing score={metrics.focusLive || 0} />
                <p className="text-sm text-text-muted mt-8 font-medium leading-relaxed bg-glass-hover p-4 rounded-2xl border border-glass-border/30">
                  {recommendation?.suggestion
                    ? recommendation.suggestion
                    : loading
                      ? "Loading insights…"
                      : null}
                </p>
              </div>
            </Card>
          </Motion.div>
        </div>

        {/* BOTTOM SECTION: AI Insights */}
        <Motion.div
          className="col-span-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="p-8 pb-10">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-brand-500/20 p-2.5 rounded-xl">
                <Sparkles className="w-6 h-6 text-brand-500" />
              </div>
              <div>
                <h3 className="text-2xl font-extrabold text-root-fg tracking-tight">
                  AI Generated Insights
                </h3>
                <p className="text-text-muted font-medium mt-1">
                  Personalized actionable feedback driven by deep learning
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {loading ? (
                <div className="text-text-muted font-semibold">
                  Loading insights…
                </div>
              ) : error ? (
                <div className="text-red-500 font-semibold">{error}</div>
              ) : insights.length === 0 ? (
                <div className="text-text-muted font-semibold">
                  No insights yet.
                </div>
              ) : (
                insights.map((ins, idx) => {
                  const accent =
                    ins.accent === "orange"
                      ? "orange"
                      : ins.accent === "cyan"
                        ? "cyan"
                        : ins.accent === "green"
                          ? "green"
                          : "brand";
                  const border =
                    accent === "orange"
                      ? "hover:border-orange-500/50"
                      : accent === "cyan"
                        ? "hover:border-cyan-500/50"
                        : accent === "green"
                          ? "hover:border-green-500/50"
                          : "hover:border-brand-500/50";
                  const iconBg =
                    accent === "orange"
                      ? "bg-orange-500/10 text-orange-500"
                      : accent === "cyan"
                        ? "bg-cyan-500/10 text-cyan-500"
                        : accent === "green"
                          ? "bg-green-500/10 text-green-500"
                          : "bg-brand-500/10 text-brand-500";

                  return (
                    <div
                      key={idx}
                      className={`bg-glass-base border border-glass-border/40 ${border} rounded-2xl p-6 flex gap-5 items-start transition-all hover:bg-glass-hover hover:shadow-lg hover:-translate-y-1 group cursor-pointer`}
                    >
                      <div
                        className={`${iconBg} p-4 rounded-2xl shrink-0 group-hover:scale-110 transition-transform`}
                      >
                        {React.cloneElement(ins.icon, { className: "w-8 h-8" })}
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-root-fg mb-1">
                          {ins.title}
                        </h4>
                        <p className="text-sm text-text-muted leading-relaxed">
                          {ins.description}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </Motion.div>
      </div>
    </DashboardLayout>
  );
}
