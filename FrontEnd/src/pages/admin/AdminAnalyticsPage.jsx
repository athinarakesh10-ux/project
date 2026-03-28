import React, { useEffect, useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Brain,
  AlertTriangle,
  Smile,
  Frown,
  Flame,
  Activity,
  RefreshCw,
  BookOpen,
  Clock3,
} from "lucide-react";

import DashboardLayout from "../../components/DashboardLayout";
import { Card, CardContent } from "../../components/ui/Card";
import AdminSectionHeader from "../../components/admin/AdminSectionHeader";
import AdminStatCard from "../../components/admin/AdminStatCard";
import { adminApi } from "../../services/adminApi";

const EMOTION_COLORS = {
  happy: "#22c55e",
  confused: "#f59e0b",
  angry: "#ef4444",
};

function InsightChip({ label, tone = "default" }) {
  const tones = {
    default: "border-glass-border bg-glass-base text-text-muted",
    success: "border-green-500/20 bg-green-500/10 text-green-500",
    warning: "border-orange-500/20 bg-orange-500/10 text-orange-500",
    danger: "border-red-500/20 bg-red-500/10 text-red-500",
    info: "border-cyan-500/20 bg-cyan-500/10 text-cyan-500",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${tones[tone] || tones.default}`}
    >
      {label}
    </span>
  );
}

function AnalyticsCard({ title, subtitle, children, icon: Icon }) {
  return (
    <Card className="h-full">
      <CardContent className="p-6 h-full">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold text-root-fg tracking-tight">
              {title}
            </h3>
            {subtitle ? (
              <p className="mt-1 text-sm font-medium text-text-muted">
                {subtitle}
              </p>
            ) : null}
          </div>

          {Icon ? (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/20 shrink-0">
              <Icon className="h-5 w-5" />
            </div>
          ) : null}
        </div>

        {children}
      </CardContent>
    </Card>
  );
}

function LoadingState() {
  return (
    <DashboardLayout>
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-glass-border bg-glass-base px-8 py-10 text-center">
          <RefreshCw className="h-10 w-10 animate-spin text-brand-500" />
          <div>
            <p className="text-lg font-bold text-root-fg">Loading analytics</p>
            <p className="mt-1 text-sm text-text-muted">
              Fetching emotion trends and learning insights...
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <DashboardLayout>
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-xl rounded-3xl border border-red-500/20 bg-red-500/5 px-8 py-10 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-500" />
          <h2 className="mt-4 text-2xl font-extrabold text-root-fg">
            Unable to load analytics
          </h2>
          <p className="mt-2 text-sm font-medium text-text-muted">{message}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-brand-600 to-cyan-500 px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function AdminAnalyticsPage() {
  const [emotionData, setEmotionData] = useState({
    happy: 0,
    confused: 0,
    angry: 0,
  });
  const [learningData, setLearningData] = useState({
    avgFocusScore: 0,
    difficultTopics: [],
    dropOffPoints: [],
  });
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [emotionResponse, learningResponse, overviewResponse] =
        await Promise.all([
          adminApi.getEmotionAnalytics(),
          adminApi.getLearningAnalytics(),
          adminApi.getOverview(),
        ]);

      setEmotionData({
        happy: Number(emotionResponse?.happy || 0),
        confused: Number(emotionResponse?.confused || 0),
        angry: Number(emotionResponse?.angry || 0),
      });

      setLearningData({
        avgFocusScore: Number(learningResponse?.avgFocusScore || 0),
        difficultTopics: learningResponse?.difficultTopics || [],
        dropOffPoints: learningResponse?.dropOffPoints || [],
      });

      setOverview(overviewResponse?.data || null);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load admin analytics.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const pieData = useMemo(
    () => [
      { name: "Happy", key: "happy", value: emotionData.happy },
      { name: "Confused", key: "confused", value: emotionData.confused },
      { name: "Angry", key: "angry", value: emotionData.angry },
    ],
    [emotionData],
  );

  const difficultTopicsChart = useMemo(
    () =>
      (learningData.difficultTopics || []).map((topic) => ({
        name:
          topic.title?.length > 18
            ? `${topic.title.slice(0, 18)}...`
            : topic.title || "Unknown",
        confusion: Number(topic.confusionRate || 0),
        frustration: Number(topic.frustrationRate || 0),
      })),
    [learningData.difficultTopics],
  );

  const topDifficultTopic = learningData.difficultTopics?.[0];
  const topDropOff = learningData.dropOffPoints?.[0];
  const totalUsers = overview?.totals?.users || 0;
  const blockedUsers = overview?.totals?.blockedUsers || 0;

  if (loading) return <LoadingState />;
  if (error)
    return <ErrorState message={error} onRetry={() => loadAnalytics()} />;

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        <AdminSectionHeader
          icon={Activity}
          title="Admin Analytics"
          description="Track emotion distribution, average focus, difficult topics, and drop-off points across your learning platform."
          actions={
            <button
              type="button"
              onClick={() => loadAnalytics({ silent: true })}
              className="inline-flex items-center gap-2 rounded-2xl border border-glass-border bg-glass-base px-4 py-3 text-sm font-bold text-root-fg transition hover:bg-glass-hover"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh Data
            </button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <AdminStatCard
            title="Average Focus Score"
            value={`${Math.round(learningData.avgFocusScore || 0)}%`}
            subtitle="Calculated from tracked learner behavior"
            icon={<Brain className="h-7 w-7" />}
            accent="brand"
          />
          <AdminStatCard
            title="Happy Emotion Share"
            value={`${Math.round(emotionData.happy || 0)}%`}
            subtitle="Positive learning sentiment"
            icon={<Smile className="h-7 w-7" />}
            accent="green"
          />
          <AdminStatCard
            title="Confusion Alerts"
            value={`${Math.round(emotionData.confused || 0)}%`}
            subtitle="Signals topics needing reinforcement"
            icon={<Frown className="h-7 w-7" />}
            accent="orange"
          />
          <AdminStatCard
            title="Blocked Users"
            value={blockedUsers}
            subtitle={`Total users monitored: ${totalUsers}`}
            icon={<Flame className="h-7 w-7" />}
            accent="red"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
          <div className="xl:col-span-2">
            <AnalyticsCard
              title="Emotion Distribution"
              subtitle="Live percentage mix of recorded emotions"
              icon={Smile}
            >
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={75}
                      outerRadius={115}
                      paddingAngle={4}
                    >
                      {pieData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={EMOTION_COLORS[entry.key] || "#6366f1"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value}%`, "Share"]}
                      contentStyle={{
                        backgroundColor: "rgba(15, 23, 42, 0.95)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "16px",
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {pieData.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-glass-border bg-glass-base p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor:
                            EMOTION_COLORS[item.key] || "#6366f1",
                        }}
                      />
                      <span className="text-sm font-bold text-root-fg">
                        {item.name}
                      </span>
                    </div>
                    <p className="mt-2 text-2xl font-black text-root-fg">
                      {Math.round(item.value)}%
                    </p>
                  </div>
                ))}
              </div>
            </AnalyticsCard>
          </div>

          <div className="xl:col-span-3">
            <AnalyticsCard
              title="Difficult Topics"
              subtitle="Modules showing higher confusion and frustration"
              icon={BookOpen}
            >
              {difficultTopicsChart.length > 0 ? (
                <>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={difficultTopicsChart}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--glass-border)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          stroke="var(--text-subtle)"
                          tick={{ fill: "var(--text-subtle)", fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="var(--text-subtle)"
                          tick={{ fill: "var(--text-subtle)", fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "rgba(15, 23, 42, 0.95)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: "16px",
                            color: "#fff",
                          }}
                        />
                        <Bar
                          dataKey="confusion"
                          fill="#f59e0b"
                          radius={[8, 8, 0, 0]}
                        />
                        <Bar
                          dataKey="frustration"
                          fill="#ef4444"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {topDifficultTopic ? (
                    <div className="mt-4 rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <InsightChip
                          label="Top Difficult Topic"
                          tone="warning"
                        />
                        <p className="text-sm font-bold text-root-fg">
                          {topDifficultTopic.title}
                        </p>
                      </div>
                      <p className="mt-2 text-sm text-text-muted">
                        Confusion rate:{" "}
                        <span className="font-bold text-orange-500">
                          {Math.round(topDifficultTopic.confusionRate || 0)}%
                        </span>{" "}
                        • Frustration rate:{" "}
                        <span className="font-bold text-red-500">
                          {Math.round(topDifficultTopic.frustrationRate || 0)}%
                        </span>
                      </p>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="rounded-2xl border border-glass-border bg-glass-base p-8 text-center">
                  <p className="text-lg font-bold text-root-fg">
                    No difficult topics yet
                  </p>
                  <p className="mt-2 text-sm text-text-muted">
                    Topic insights will appear as emotion and learning activity
                    data accumulates.
                  </p>
                </div>
              )}
            </AnalyticsCard>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          <AnalyticsCard
            title="Learning Insights"
            subtitle="Key metrics your team should monitor"
            icon={Brain}
          >
            <div className="space-y-4">
              <div className="rounded-2xl border border-glass-border bg-glass-base p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500">
                    <Brain className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-text-subtle">
                      Avg Focus
                    </p>
                    <p className="text-lg font-extrabold text-root-fg">
                      {Math.round(learningData.avgFocusScore || 0)}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-glass-border bg-glass-base p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-500">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-text-subtle">
                      Difficult Topics
                    </p>
                    <p className="text-lg font-extrabold text-root-fg">
                      {learningData.difficultTopics?.length || 0}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-glass-border bg-glass-base p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
                    <Clock3 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-text-subtle">
                      Drop-off Points
                    </p>
                    <p className="text-lg font-extrabold text-root-fg">
                      {learningData.dropOffPoints?.length || 0}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Drop-off Analysis"
            subtitle="Lessons where users leave early"
            icon={Clock3}
          >
            {learningData.dropOffPoints?.length ? (
              <div className="space-y-4">
                {learningData.dropOffPoints.slice(0, 4).map((point, index) => (
                  <div
                    key={`${point.lessonId || index}-${point.lessonTitle}`}
                    className="rounded-2xl border border-red-500/15 bg-red-500/5 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <InsightChip
                        label={`#${index + 1} Drop-off`}
                        tone="danger"
                      />
                      {point.moduleTitle ? (
                        <InsightChip label={point.moduleTitle} tone="info" />
                      ) : null}
                    </div>

                    <p className="mt-3 text-base font-bold text-root-fg">
                      {point.lessonTitle || "Unknown lesson"}
                    </p>

                    <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-black/10 px-3 py-2">
                        <span className="text-text-subtle">Avg watch time</span>
                        <p className="font-bold text-root-fg">
                          {Math.round(point.avgWatchTime || 0)} min
                        </p>
                      </div>
                      <div className="rounded-xl bg-black/10 px-3 py-2">
                        <span className="text-text-subtle">Completion</span>
                        <p className="font-bold text-root-fg">
                          {Math.round(point.completionRate || 0)}%
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-glass-border bg-glass-base p-8 text-center">
                <p className="text-lg font-bold text-root-fg">
                  No drop-off points detected
                </p>
                <p className="mt-2 text-sm text-text-muted">
                  Once lesson activity is tracked, this panel will highlight
                  where students stop watching.
                </p>
              </div>
            )}
          </AnalyticsCard>

          <AnalyticsCard
            title="Priority Actions"
            subtitle="Suggested operational follow-ups"
            icon={AlertTriangle}
          >
            <div className="space-y-4">
              <div className="rounded-2xl border border-green-500/15 bg-green-500/5 p-4">
                <div className="flex items-center gap-2">
                  <InsightChip label="Positive Signal" tone="success" />
                </div>
                <p className="mt-3 text-sm font-medium text-text-muted">
                  Happy emotion share is currently{" "}
                  <span className="font-bold text-green-500">
                    {Math.round(emotionData.happy || 0)}%
                  </span>
                  . Maintain this by reinforcing your best-performing modules.
                </p>
              </div>

              <div className="rounded-2xl border border-orange-500/15 bg-orange-500/5 p-4">
                <div className="flex items-center gap-2">
                  <InsightChip label="Needs Attention" tone="warning" />
                </div>
                <p className="mt-3 text-sm font-medium text-text-muted">
                  {topDifficultTopic
                    ? `Review ${topDifficultTopic.title}, which has the highest confusion trend in the current dataset.`
                    : "Monitor upcoming emotion logs to identify difficult modules quickly."}
                </p>
              </div>

              <div className="rounded-2xl border border-red-500/15 bg-red-500/5 p-4">
                <div className="flex items-center gap-2">
                  <InsightChip label="Risk Alert" tone="danger" />
                </div>
                <p className="mt-3 text-sm font-medium text-text-muted">
                  {topDropOff
                    ? `${topDropOff.lessonTitle} shows the strongest drop-off pattern. Consider shortening the lesson intro or adding checkpoints.`
                    : "No major drop-off risk has been detected yet."}
                </p>
              </div>
            </div>
          </AnalyticsCard>
        </div>
      </div>
    </DashboardLayout>
  );
}
