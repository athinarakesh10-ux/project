import React, { useEffect, useMemo, useState } from "react";
import { Settings, Save, RefreshCw, ToggleLeft, Timer, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import DashboardLayout from "../../components/DashboardLayout";
import AdminSectionHeader from "../../components/admin/AdminSectionHeader";
import { Card, CardContent } from "../../components/ui/Card";
import { adminApi } from "../../services/adminApi";

const DEFAULT_SETTINGS = {
  emotionTrackingEnabled: true,
  captureInterval: 5,
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [initialSettings, setInitialSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const hasChanges = useMemo(() => {
    return (
      settings.emotionTrackingEnabled !== initialSettings.emotionTrackingEnabled ||
      Number(settings.captureInterval) !== Number(initialSettings.captureInterval)
    );
  }, [settings, initialSettings]);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        setError("");
        setMessage("");

        const response = await adminApi.getSettings();
        const data = response?.data || response || DEFAULT_SETTINGS;

        const normalized = {
          emotionTrackingEnabled:
            typeof data.emotionTrackingEnabled === "boolean"
              ? data.emotionTrackingEnabled
              : DEFAULT_SETTINGS.emotionTrackingEnabled,
          captureInterval:
            Number(data.captureInterval) > 0
              ? Number(data.captureInterval)
              : DEFAULT_SETTINGS.captureInterval,
        };

        setSettings(normalized);
        setInitialSettings(normalized);
      } catch (err) {
        setError(
          err?.response?.data?.message || "Failed to load admin settings."
        );
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const handleToggle = () => {
    setSettings((prev) => ({
      ...prev,
      emotionTrackingEnabled: !prev.emotionTrackingEnabled,
    }));
  };

  const handleIntervalChange = (event) => {
    const value = event.target.value;
    setSettings((prev) => ({
      ...prev,
      captureInterval: value,
    }));
  };

  const handleReset = () => {
    setSettings(initialSettings);
    setMessage("");
    setError("");
  };

  const handleSave = async () => {
    const interval = Number(settings.captureInterval);

    if (!Number.isInteger(interval) || interval < 1 || interval > 3600) {
      setError("Capture interval must be an integer between 1 and 3600 seconds.");
      setMessage("");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        emotionTrackingEnabled: settings.emotionTrackingEnabled,
        captureInterval: interval,
      };

      const response = await adminApi.updateSettings(payload);
      const data = response?.data || payload;

      const normalized = {
        emotionTrackingEnabled: !!data.emotionTrackingEnabled,
        captureInterval: Number(data.captureInterval) || interval,
      };

      setSettings(normalized);
      setInitialSettings(normalized);
      setMessage("Admin settings saved successfully.");
    } catch (err) {
      setError(
        err?.response?.data?.message || "Failed to save admin settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        <AdminSectionHeader
          icon={Settings}
          title="Admin Settings"
          description="Control optional admin-side emotion tracking behavior and capture intervals without affecting the student dashboard layout."
          actions={
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleReset}
                disabled={!hasChanges || saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-glass-border bg-glass-base px-4 py-3 text-sm font-bold text-root-fg transition hover:bg-glass-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
                Reset
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={!hasChanges || saving || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-cyan-500 px-5 py-3 text-sm font-black text-white shadow-[0_0_20px_rgba(var(--brand-500),0.25)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Settings
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <Card className="xl:col-span-2">
            <CardContent className="p-6 md:p-8 space-y-8">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/30">
                  <ToggleLeft className="h-7 w-7" />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-extrabold tracking-tight text-root-fg">
                    Emotion Tracking
                  </h2>
                  <p className="mt-2 text-sm md:text-base font-medium text-text-muted">
                    Enable or disable admin-side emotion data capture controls.
                    This is useful when you want to pause analytics collection
                    during demos, testing, or privacy-sensitive reviews.
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-glass-border bg-glass-base p-6 text-sm font-semibold text-text-muted">
                  Loading settings...
                </div>
              ) : (
                <>
                  <div className="rounded-2xl border border-glass-border bg-glass-base p-5">
                    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-base font-bold text-root-fg">
                          Emotion Tracking Status
                        </p>
                        <p className="mt-1 text-sm text-text-muted">
                          Turn tracking on to allow analytics updates and keep
                          it off when you want to temporarily stop new capture.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleToggle}
                        className={`relative inline-flex h-14 w-28 items-center rounded-full border transition ${
                          settings.emotionTrackingEnabled
                            ? "border-green-500/40 bg-green-500/20"
                            : "border-glass-border bg-root-bg/50"
                        }`}
                      >
                        <motion.span
                          layout
                          transition={{ type: "spring", stiffness: 300, damping: 24 }}
                          className={`mx-1 inline-flex h-12 w-12 items-center justify-center rounded-full text-xs font-black shadow-lg ${
                            settings.emotionTrackingEnabled
                              ? "translate-x-14 bg-green-500 text-white"
                              : "translate-x-0 bg-panel-bg text-text-muted"
                          }`}
                        >
                          {settings.emotionTrackingEnabled ? "ON" : "OFF"}
                        </motion.span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-glass-border bg-glass-base p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-500 ring-1 ring-inset ring-cyan-500/30">
                        <Timer className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor="captureInterval"
                          className="text-base font-bold text-root-fg"
                        >
                          Capture Interval
                        </label>
                        <p className="mt-1 text-sm text-text-muted">
                          Set how often emotion capture should run, in seconds.
                          Recommended range: 3–15 seconds for demos and
                          lightweight tracking.
                        </p>

                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                          <input
                            id="captureInterval"
                            type="number"
                            min="1"
                            max="3600"
                            step="1"
                            value={settings.captureInterval}
                            onChange={handleIntervalChange}
                            className="w-full max-w-xs rounded-xl border border-glass-border bg-panel-bg px-4 py-3 text-root-fg outline-none transition focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/40"
                          />
                          <span className="text-sm font-semibold text-text-muted">
                            seconds
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {(message || error) && (
                    <div
                      className={`rounded-2xl border px-4 py-4 text-sm font-semibold ${
                        error
                          ? "border-red-500/30 bg-red-500/10 text-red-500"
                          : "border-green-500/30 bg-green-500/10 text-green-500"
                      }`}
                    >
                      {error || message}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500 ring-1 ring-inset ring-orange-500/30">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-extrabold text-root-fg">
                    Recommended Defaults
                  </h3>
                </div>

                <ul className="space-y-3 text-sm text-text-muted font-medium">
                  <li className="rounded-xl border border-glass-border bg-glass-base px-4 py-3">
                    Keep tracking <span className="font-bold text-root-fg">enabled</span> for
                    production analytics visibility.
                  </li>
                  <li className="rounded-xl border border-glass-border bg-glass-base px-4 py-3">
                    Use <span className="font-bold text-root-fg">5 seconds</span> as a balanced
                    capture interval for demos.
                  </li>
                  <li className="rounded-xl border border-glass-border bg-glass-base px-4 py-3">
                    Increase the interval if you want lower capture frequency.
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="text-lg font-extrabold text-root-fg">
                  Current Summary
                </h3>

                <div className="rounded-2xl border border-glass-border bg-glass-base px-4 py-4">
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-text-subtle">
                    Tracking
                  </p>
                  <p
                    className={`mt-2 text-2xl font-black ${
                      settings.emotionTrackingEnabled
                        ? "text-green-500"
                        : "text-red-500"
                    }`}
                  >
                    {settings.emotionTrackingEnabled ? "Enabled" : "Disabled"}
                  </p>
                </div>

                <div className="rounded-2xl border border-glass-border bg-glass-base px-4 py-4">
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-text-subtle">
                    Interval
                  </p>
                  <p className="mt-2 text-2xl font-black text-cyan-500">
                    {Number(settings.captureInterval) || DEFAULT_SETTINGS.captureInterval}s
                  </p>
                </div>

                <p className="text-sm font-medium text-text-muted">
                  These settings are admin-configurable and designed to support
                  analytics operations without changing the student-facing flow.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
