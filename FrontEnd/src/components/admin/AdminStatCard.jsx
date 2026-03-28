import React from "react";
import { Card, CardContent } from "../ui/Card";

export default function AdminStatCard({
  title,
  value,
  subtitle,
  icon,
  accent = "brand",
  trend,
  className = "",
}) {
  const accentMap = {
    brand: {
      bg: "bg-brand-500/10",
      text: "text-brand-500",
      ring: "ring-brand-500/30",
    },
    cyan: {
      bg: "bg-cyan-500/10",
      text: "text-cyan-500",
      ring: "ring-cyan-500/30",
    },
    green: {
      bg: "bg-green-500/10",
      text: "text-green-500",
      ring: "ring-green-500/30",
    },
    orange: {
      bg: "bg-orange-500/10",
      text: "text-orange-500",
      ring: "ring-orange-500/30",
    },
    red: {
      bg: "bg-red-500/10",
      text: "text-red-500",
      ring: "ring-red-500/30",
    },
    purple: {
      bg: "bg-purple-500/10",
      text: "text-purple-500",
      ring: "ring-purple-500/30",
    },
  };

  const styles = accentMap[accent] || accentMap.brand;

  return (
    <Card className={`h-full ${className}`}>
      <CardContent className="p-6 flex items-start justify-between relative overflow-hidden">
        <div className={`absolute top-0 right-0 w-32 h-32 ${styles.bg} rounded-full blur-[40px] pointer-events-none`} />

        <div className="relative z-10 flex-1">
          <p className="text-xs text-text-subtle font-bold uppercase tracking-wider mb-2">
            {title}
          </p>

          <h3 className="text-3xl md:text-4xl font-black text-root-fg tracking-tight">
            {value}
          </h3>

          {subtitle ? (
            <p className="text-sm text-text-muted font-medium mt-2">
              {subtitle}
            </p>
          ) : null}

          {trend ? (
            <span className={`text-xs font-semibold mt-2 block ${styles.text}`}>
              {trend}
            </span>
          ) : null}
        </div>

        <div
          className={`relative z-10 w-14 h-14 rounded-2xl ${styles.bg} ${styles.text} ring-1 ring-inset ${styles.ring} flex items-center justify-center shadow-inner shrink-0`}
        >
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}
