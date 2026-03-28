import React from "react";
import { motion } from "framer-motion";

export default function AdminSectionHeader({
  icon: Icon,
  title,
  description,
  actions,
  className = "",
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col gap-4 md:flex-row md:items-end md:justify-between rounded-3xl border border-glass-border/50 bg-glass-base p-6 shadow-sm relative overflow-hidden ${className}`}
    >
      <div className="absolute top-0 right-[10%] w-56 h-56 rounded-full bg-brand-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10">
        <h1 className="flex items-center gap-3 text-3xl md:text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-brand-500 to-cyan-400">
          {Icon ? <Icon className="w-8 h-8 text-brand-500" /> : null}
          <span>{title}</span>
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-sm md:text-base font-medium text-text-muted">
            {description}
          </p>
        ) : null}
      </div>

      {actions ? <div className="relative z-10">{actions}</div> : null}
    </motion.div>
  );
}
