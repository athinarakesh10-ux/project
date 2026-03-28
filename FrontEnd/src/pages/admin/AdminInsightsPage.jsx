import React, { useEffect, useMemo, useState } from "react";
import { motion as Motion } from "framer-motion";
import {
  Brain,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Activity,
  TrendingDown,
  Lightbulb,
} from "lucide-react";

import DashboardLayout from "../../components/DashboardLayout";
import AdminSectionHeader from "../../components/admin/AdminSectionHeader";
import { Card, CardContent } from "../../components/ui/Card";
import adminApi from "../../services/adminApi";

const severityStyles = {
  high: {
    badge: "bg-red-500/10 text-red-500 border-red-500/20",
    iconWrap: "bg-red-500/10 text-red-500 ring-red-500/20",
    accent: "from-red-500/20 to-orange-500/10",
  },
  medium: {
    badge: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    iconWrap: "bg-orange-500/10 text-orange-500 ring-orange-500/20",
    accent: "from-orange-500/20 to-yellow-500/10",
  },
  low: {
    badge: "bg-green-500/10 text-green-500 border-green-500/20",
    iconWrap: "bg-green-500/10 text-green-500 ring-green-500/20",
    accent: "from-green-500/20 to-cyan-500/10",
  },
};

const typeIcons = {
  "difficult-topic": AlertTriangle,
  "drop-off": TrendingDown,
  "emotion-trend": Activity,
  "user-management": ShieldAlert,
  general: Lightbulb,
};

function LoadingState() {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <Card key={index}>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-5 w-36 rounded bg-glass-hover" />
              <div className="h-8 w-2/3 rounded bg-glass-hover" />
              <div className="h-4 w-full rounded bg-glass-hover" />
              <div className="h-4 w-5/6 rounded bg-glass-hover" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <Card>
      <CardContent className="p-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/20">
          <Sparkles className="h-8 w-8" />
        </div>
        <h3 className="mt-5 text-2xl font-extrabold text-root-fg">
          No AI insights yet
        </h3>
        <p className="mt-2 max-w-2xl mx-auto text-sm md:text-base font-medium text-text-muted">
          As learners interact with lessons and analytics data grows, this panel
          will surface high-priority insights like confusion hotspots, drop-off
          points, and intervention opportunities.
        </p>
      </CardContent>
    </Card>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <Card>
      <CardContent className="p-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-500 ring-1 ring-inset ring-red-500/20">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h3 className="mt-5 text-2xl font-extrabold text-root-fg">
          Failed to load insights
        </h3>
        <p className="mt-2 text-sm md:text-base font-medium text-text-muted">
          {message || "Something went wrong while fetching admin insights."}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-glass-border bg-glass-base px-4 py-2.5 text-sm font-bold text-root-fg transition hover:bg-glass-hover"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </CardContent>
    </Card>
  );
}

function InsightCard({ insight, index }) {
  const severity = insight?.severity || "low";
  const styles = severityStyles[severity] || severityStyles.low;
  const Icon = typeIcons[insight?.type] || Brain;

  return (
    <Motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
    >
      <Card className="h-full overflow-hidden">
        <CardContent className="p-6 relative">
          <div
            className={`absolute inset-x-0 top-0 h-24 bg-linear-to-r ${styles.accent} opacity-80 pointer-events-none`}
          />
          <div className="relative z-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset ${styles.iconWrap}`}
                >
                  <Icon className="h-7 w-7" />
                </div>

                <div className="min-w-0">
                  <div
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-widest ${styles.badge}`}
                  >
                    {severity} priority
                  </div>

                  <h3 className="mt-3 text-xl md:text-2xl font-extrabold tracking-tight text-root-fg">
                    {insight?.title || "Untitled insight"}
                  </h3>
                </div>
              </div>

              <div className="shrink-0 rounded-xl border border-glass-border bg-glass-base px-3 py-2 text-xs font-bold uppercase tracking-wider text-text-subtle">
                {(insight?.type || "general").replace(/-/g, " ")}
              </div>
            </div>

            <p className="mt-5 text-sm md:text-base leading-7 font-medium text-text-muted">
              {insight?.message || "No details available for this insight."}
            </p>
          </div>
        </CardContent>
      </Card>
    </Motion.div>
  );
}

export default function AdminInsightsPage() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchInsights = async (showRefreshState = false) => {
    try {
      setError("");
      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await adminApi.getInsights();
      setInsights(response?.data || []);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to fetch admin insights.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const summary = useMemo(() => {
    const counts = {
      high: 0,
      medium: 0,
      low: 0,
    };

    for (const item of insights) {
      const key = item?.severity || "low";
      counts[key] = (counts[key] || 0) + 1;
    }

    return counts;
  }, [insights]);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        <AdminSectionHeader
          icon={Brain}
          title="AI Insights"
          description="Rule-based administrative insights generated from learning activity, emotion analytics, and user signals. Use these alerts to identify difficult topics, drop-off risks, and intervention opportunities."
          actions={
            <button
              type="button"
              onClick={() => fetchInsights(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-glass-border bg-glass-base px-4 py-3 text-sm font-bold text-root-fg transition hover:bg-glass-hover disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh insights
            </button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6 flex items-start justify-between">
              <div>
                <p className="text-xs text-text-subtle font-bold uppercase tracking-wider">
                  Total insights
                </p>
                <h3 className="mt-2 text-4xl font-black tracking-tight text-root-fg">
                  {insights.length}
                </h3>
                <p className="mt-2 text-sm font-medium text-text-muted">
                  Current actionable observations
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/30">
                <Sparkles className="h-7 w-7" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 flex items-start justify-between">
              <div>
                <p className="text-xs text-text-subtle font-bold uppercase tracking-wider">
                  High priority
                </p>
                <h3 className="mt-2 text-4xl font-black tracking-tight text-root-fg">
                  {summary.high}
                </h3>
                <p className="mt-2 text-sm font-medium text-text-muted">
                  Needs immediate review
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-500 ring-1 ring-inset ring-red-500/30">
                <ShieldAlert className="h-7 w-7" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 flex items-start justify-between">
              <div>
                <p className="text-xs text-text-subtle font-bold uppercase tracking-wider">
                  Healthy signals
                </p>
                <h3 className="mt-2 text-4xl font-black tracking-tight text-root-fg">
                  {summary.low}
                </h3>
                <p className="mt-2 text-sm font-medium text-text-muted">
                  Low-risk positive observations
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-500/10 text-green-500 ring-1 ring-inset ring-green-500/30">
                <CheckCircle2 className="h-7 w-7" />
              </div>
            </CardContent>
          </Card>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={() => fetchInsights(true)} />
        ) : insights.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {insights.map((insight, index) => (
              <InsightCard
                key={`${insight.type || "general"}-${index}`}
                insight={insight}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
