import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export default function AdminModal({
  open,
  title,
  description,
  children,
  onClose,
  footer,
  size = "lg",
}) {
  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-2xl",
    lg: "max-w-4xl",
    xl: "max-w-6xl",
  };

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 md:p-6">
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={`w-full ${sizeClasses[size] || sizeClasses.lg} max-h-[90vh] overflow-hidden rounded-3xl border border-glass-border bg-panel-bg shadow-2xl`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-glass-border px-6 py-5 md:px-8">
                <div className="min-w-0">
                  <h2 className="text-2xl font-extrabold tracking-tight text-root-fg">
                    {title}
                  </h2>
                  {description ? (
                    <p className="mt-1 text-sm font-medium text-text-muted">
                      {description}
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-glass-border bg-glass-base text-text-muted transition hover:bg-glass-hover hover:text-root-fg"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="max-h-[calc(90vh-148px)] overflow-y-auto px-6 py-6 md:px-8">
                {children}
              </div>

              {footer ? (
                <div className="border-t border-glass-border px-6 py-4 md:px-8">
                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
                    {footer}
                  </div>
                </div>
              ) : null}
            </motion.div>
          </div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
