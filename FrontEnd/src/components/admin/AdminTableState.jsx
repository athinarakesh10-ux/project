import React from "react";
import { AlertCircle, Loader2, Inbox } from "lucide-react";

export default function AdminTableState({
  loading = false,
  error = "",
  isEmpty = false,
  emptyTitle = "No data found",
  emptyDescription = "There is nothing to display right now.",
  colSpan = 1,
}) {
  if (loading) {
    return (
      <tr>
        <td colSpan={colSpan} className="px-6 py-12">
          <div className="flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
            <p className="text-sm font-semibold text-text-muted">
              Loading data...
            </p>
          </div>
        </td>
      </tr>
    );
  }

  if (error) {
    return (
      <tr>
        <td colSpan={colSpan} className="px-6 py-12">
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-8 text-center">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <div>
              <p className="text-sm font-bold text-red-500">Something went wrong</p>
              <p className="mt-1 text-sm text-text-muted">{error}</p>
            </div>
          </div>
        </td>
      </tr>
    );
  }

  if (isEmpty) {
    return (
      <tr>
        <td colSpan={colSpan} className="px-6 py-12">
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-3 rounded-2xl border border-glass-border bg-glass-base px-6 py-8 text-center">
            <Inbox className="h-8 w-8 text-text-subtle" />
            <div>
              <p className="text-sm font-bold text-root-fg">{emptyTitle}</p>
              <p className="mt-1 text-sm text-text-muted">
                {emptyDescription}
              </p>
            </div>
          </div>
        </td>
      </tr>
    );
  }

  return null;
}
