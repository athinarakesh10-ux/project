import React, { useEffect, useState } from "react";
import { motion as Motion } from "framer-motion";
import {
  BookOpen,
  Brain,
  AlertTriangle,
  Layers,
  Users,
  Video,
  Sparkles,
  TrendingDown,
  Activity,
} from "lucide-react";

import DashboardLayout from "../../components/DashboardLayout";
import { Card, CardContent } from "../../components/ui/Card";
import AdminSectionHeader from "../../components/admin/AdminSectionHeader";
import AdminStatCard from "../../components/admin/AdminStatCard";
import adminApi from "../../services/adminApi";

function LoadingBlock({ label = "Loading overview..." }) {
  return (
    <div className="flex items-center justify-center rounded-3xl border border-glass-border bg-glass-base px-6 py-16">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="text-sm font-semibold text-text-muted">{label}</p>
      </div>
    </div>
  );
}

function ErrorBlock({ message, onRetry }) {
  return (
    <div className="rounded-3xl border border-red-500/20 bg-red-500/5 px-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <AlertTriangle className="h-10 w-10 text-red-500" />
        <div>
          <p className="text-base font-bold text-red-500">
            Failed to load admin overview
          </p>
          <p className="mt-1 text-sm text-text-muted">{message}</p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-400"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

function InsightBadge({ severity }) {
  const styles = {
    high: "bg-red-500/10 text-red-500 border-red-500/20",
    medium: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    low: "bg-green-500/10 text-green-500 border-green-500/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wider ${
        styles[severity] || styles.low
      }`}
    >
      {severity || "low"}
    </span>
  );
}

function EmotionBar({ label, value, colorClass }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span className="text-root-fg">{label}</span>
        <span className="text-text-muted">{value}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-glass-border/40">
        <div
          className={`h-full rounded-full ${colorClass}`}
          style={{
            width: `${Math.max(0, Math.min(100, Number(value) || 0))}%`,
          }}
        />
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setPageError("");
      const response = await adminApi.getOverview();
      setOverview(response?.data || null);
    } catch (error) {
      setPageError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to fetch admin overview data.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const totals = overview?.totals || {};
  const emotions = overview?.emotions || {};
  const difficultTopics = overview?.learning?.difficultTopics || [];
  const dropOffPoints = overview?.learning?.dropOffPoints || [];
  const avgFocusScore = overview?.learning?.avgFocusScore || 0;
  const insights = overview?.insights || [];

  const topDifficultTopic = difficultTopics[0] || null;
  const topDropOffPoint = dropOffPoints[0] || null;

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        <AdminSectionHeader
          icon={Sparkles}
          title="Admin Overview"
          description="Monitor platform content, learner activity, emotion trends, and AI-generated platform insights from one place."
          actions={
            <button
              type="button"
              onClick={fetchOverview}
              className="inline-flex items-center gap-2 rounded-2xl border border-glass-border bg-glass-base px-5 py-3 text-sm font-bold text-root-fg transition hover:bg-glass-hover hover:border-brand-500/30"
            >
              <Activity className="h-4 w-4 text-brand-500" />
              Refresh Data
            </button>
          }
        />

        {loading ? <LoadingBlock /> : null}
        {!loading && pageError ? (
          <ErrorBlock message={pageError} onRetry={fetchOverview} />
        ) : null}

        {!loading && !pageError ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6">
              <Motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <AdminStatCard
                  title="Courses"
                  value={totals.courses ?? 0}
                  subtitle="Published learning tracks"
                  icon={<BookOpen className="h-7 w-7" />}
                  accent="brand"
                />
              </Motion.div>

              <Motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                <AdminStatCard
                  title="Modules"
                  value={totals.modules ?? 0}
                  subtitle="Structured content units"
                  icon={<Layers className="h-7 w-7" />}
                  accent="cyan"
                />
              </Motion.div>

              <Motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <AdminStatCard
                  title="Lessons"
                  value={totals.lessons ?? 0}
                  subtitle="Video lessons available"
                  icon={<Video className="h-7 w-7" />}
                  accent="purple"
                />
              </Motion.div>

              <Motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <AdminStatCard
                  title="Users"
                  value={totals.users ?? 0}
                  subtitle="Accounts in the platform"
                  icon={<Users className="h-7 w-7" />}
                  accent="green"
                />
              </Motion.div>

              <Motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <AdminStatCard
                  title="Blocked Users"
                  value={totals.blockedUsers ?? 0}
                  subtitle="Accounts requiring review"
                  icon={<AlertTriangle className="h-7 w-7" />}
                  accent={(totals.blockedUsers || 0) > 0 ? "red" : "orange"}
                />
              </Motion.div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              <Motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                className="xl:col-span-1"
              >
                <Card className="h-full">
                  <CardContent className="p-6 md:p-8">
                    <div className="mb-6 flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/20">
                        <Brain className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-extrabold text-root-fg">
                          Emotion Distribution
                        </h2>
                        <p className="text-sm font-medium text-text-muted">
                          Aggregated learner emotion signals
                        </p>
                      </div>
                    </div>

                    <div className="space-y-5">
                      <EmotionBar
                        label="Happy"
                        value={Number(emotions.happy || 0).toFixed(2)}
                        colorClass="bg-green-500"
                      />
                      <EmotionBar
                        label="Confused"
                        value={Number(emotions.confused || 0).toFixed(2)}
                        colorClass="bg-orange-500"
                      />
                      <EmotionBar
                        label="Angry"
                        value={Number(emotions.angry || 0).toFixed(2)}
                        colorClass="bg-red-500"
                      />
                    </div>
                  </CardContent>
                </Card>
              </Motion.div>

              <Motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="xl:col-span-2"
              >
                <Card className="h-full">
                  <CardContent className="p-6 md:p-8">
                    <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
                      <div>
                        <h2 className="text-xl font-extrabold text-root-fg">
                          Learning Health Snapshot
                        </h2>
                        <p className="text-sm font-medium text-text-muted">
                          Core metrics derived from watch activity and emotion
                          data
                        </p>
                      </div>

                      <div className="rounded-2xl border border-glass-border bg-glass-base px-4 py-3">
                        <p className="text-[11px] font-black uppercase tracking-wider text-text-subtle">
                          Avg Focus Score
                        </p>
                        <p className="mt-1 text-2xl font-black text-brand-500">
                          {Number(avgFocusScore || 0).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="rounded-2xl border border-glass-border bg-glass-base p-5">
                        <div className="flex items-center gap-3">
                          <TrendingDown className="h-5 w-5 text-orange-500" />
                          <h3 className="text-base font-bold text-root-fg">
                            Top Difficult Topic
                          </h3>
                        </div>

                        {topDifficultTopic ? (
                          <div className="mt-4 space-y-3">
                            <p className="text-lg font-extrabold text-root-fg">
                              {topDifficultTopic.title}
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="rounded-xl bg-panel-bg/70 px-4 py-3">
                                <p className="text-xs font-black uppercase tracking-wider text-text-subtle">
                                  Confusion
                                </p>
                                <p className="mt-1 text-xl font-black text-orange-500">
                                  {Number(
                                    topDifficultTopic.confusionRate || 0,
                                  ).toFixed(2)}
                                  %
                                </p>
                              </div>
                              <div className="rounded-xl bg-panel-bg/70 px-4 py-3">
                                <p className="text-xs font-black uppercase tracking-wider text-text-subtle">
                                  Frustration
                                </p>
                                <p className="mt-1 text-xl font-black text-red-500">
                                  {Number(
                                    topDifficultTopic.frustrationRate || 0,
                                  ).toFixed(2)}
                                  %
                                </p>
                              </div>
                            </div>
                            <p className="text-sm font-medium text-text-muted">
                              Issue count: {topDifficultTopic.issueCount ?? 0}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-4 text-sm font-medium text-text-muted">
                            No difficult topic data available yet.
                          </p>
                        )}
                      </div>

                      <div className="rounded-2xl border border-glass-border bg-glass-base p-5">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                          <h3 className="text-base font-bold text-root-fg">
                            Top Drop-off Point
                          </h3>
                        </div>

                        {topDropOffPoint ? (
                          <div className="mt-4 space-y-3">
                            <p className="text-lg font-extrabold text-root-fg">
                              {topDropOffPoint.lessonTitle}
                            </p>
                            <p className="text-sm font-medium text-text-muted">
                              Module: {topDropOffPoint.moduleTitle || "N/A"}
                            </p>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="rounded-xl bg-panel-bg/70 px-4 py-3">
                                <p className="text-xs font-black uppercase tracking-wider text-text-subtle">
                                  Avg Watch
                                </p>
                                <p className="mt-1 text-xl font-black text-cyan-500">
                                  {Number(
                                    topDropOffPoint.avgWatchTime || 0,
                                  ).toFixed(2)}{" "}
                                  min
                                </p>
                              </div>
                              <div className="rounded-xl bg-panel-bg/70 px-4 py-3">
                                <p className="text-xs font-black uppercase tracking-wider text-text-subtle">
                                  Completion
                                </p>
                                <p className="mt-1 text-xl font-black text-red-500">
                                  {Number(
                                    topDropOffPoint.completionRate || 0,
                                  ).toFixed(2)}
                                  %
                                </p>
                              </div>
                            </div>

                            <p className="text-sm font-medium text-text-muted">
                              {topDropOffPoint.summary}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-4 text-sm font-medium text-text-muted">
                            No drop-off data available yet.
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Motion.div>
            </div>

            <div className="grid grid-cols-1 2xl:grid-cols-5 gap-8">
              <Motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                className="2xl:col-span-3"
              >
                <Card className="h-full">
                  <CardContent className="p-6 md:p-8">
                    <div className="mb-6">
                      <h2 className="text-xl font-extrabold text-root-fg">
                        AI Insights
                      </h2>
                      <p className="text-sm font-medium text-text-muted">
                        Rule-based alerts generated from the current analytics
                        state
                      </p>
                    </div>

                    <div className="space-y-4">
                      {insights.length > 0 ? (
                        insights.map((insight, index) => (
                          <Motion.div
                            key={`${insight.type || "insight"}-${index}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.06 }}
                            className="rounded-2xl border border-glass-border bg-glass-base p-5"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <p className="text-lg font-extrabold text-root-fg">
                                  {insight.title}
                                </p>
                                <p className="mt-2 text-sm font-medium leading-6 text-text-muted">
                                  {insight.message}
                                </p>
                              </div>
                              <InsightBadge severity={insight.severity} />
                            </div>
                          </Motion.div>
                        ))
                      ) : (
                        <div className="rounded-2xl border border-glass-border bg-glass-base p-6 text-sm font-medium text-text-muted">
                          No AI insights available yet.
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Motion.div>

              <Motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="2xl:col-span-2"
              >
                <Card className="h-full">
                  <CardContent className="p-6 md:p-8">
                    <div className="mb-6">
                      <h2 className="text-xl font-extrabold text-root-fg">
                        Detailed Learning Insights
                      </h2>
                      <p className="text-sm font-medium text-text-muted">
                        Additional difficult topics and lesson drop-off
                        observations
                      </p>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-text-subtle">
                          Difficult Topics
                        </h3>
                        <div className="mt-3 space-y-3">
                          {difficultTopics.length ? (
                            difficultTopics.slice(0, 3).map((topic, idx) => (
                              <div
                                key={`${topic.moduleId || topic.title}-${idx}`}
                                className="rounded-2xl border border-glass-border bg-glass-base px-4 py-4"
                              >
                                <p className="font-bold text-root-fg">
                                  {topic.title}
                                </p>
                                <p className="mt-1 text-sm text-text-muted">
                                  Confusion{" "}
                                  {Number(topic.confusionRate || 0).toFixed(2)}%
                                  • Frustration{" "}
                                  {Number(topic.frustrationRate || 0).toFixed(
                                    2,
                                  )}
                                  %
                                </p>
                              </div>
                            ))
                          ) : (
                            <p className="rounded-2xl border border-glass-border bg-glass-base px-4 py-4 text-sm text-text-muted">
                              No difficult topic records found.
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-text-subtle">
                          Drop-off Points
                        </h3>
                        <div className="mt-3 space-y-3">
                          {dropOffPoints.length ? (
                            dropOffPoints.slice(0, 3).map((point, idx) => (
                              <div
                                key={`${point.lessonId || point.lessonTitle}-${idx}`}
                                className="rounded-2xl border border-glass-border bg-glass-base px-4 py-4"
                              >
                                <p className="font-bold text-root-fg">
                                  {point.lessonTitle}
                                </p>
                                <p className="mt-1 text-sm text-text-muted">
                                  Avg Watch{" "}
                                  {Number(point.avgWatchTime || 0).toFixed(2)}{" "}
                                  min • Completion{" "}
                                  {Number(point.completionRate || 0).toFixed(2)}
                                  %
                                </p>
                              </div>
                            ))
                          ) : (
                            <p className="rounded-2xl border border-glass-border bg-glass-base px-4 py-4 text-sm text-text-muted">
                              No drop-off point records found.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Motion.div>
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
