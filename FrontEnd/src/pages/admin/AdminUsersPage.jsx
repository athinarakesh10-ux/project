import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  ShieldBan,
  Trash2,
  Users,
  Mail,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { motion as Motion } from "framer-motion";
import DashboardLayout from "../../components/DashboardLayout";
import AdminSectionHeader from "../../components/admin/AdminSectionHeader";
import AdminStatCard from "../../components/admin/AdminStatCard";
import AdminTableState from "../../components/admin/AdminTableState";
import { Card, CardContent } from "../../components/ui/Card";
import { adminApi } from "../../services/adminApi";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getInitials = (name = "") => {
  const parts = name.trim().split(" ").filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || "U";
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = useCallback(
    async (searchValue = query) => {
      try {
        setLoading(true);
        setError("");
        const response = await adminApi.getUsers(searchValue);
        setUsers(response?.data || []);
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load users.",
        );
      } finally {
        setLoading(false);
      }
    },
    [query],
  );

  useEffect(() => {
    loadUsers(query);
  }, [query, loadUsers]);

  const handleToggleBlock = async (user) => {
    const userId = user?._id || user?.id;
    if (!userId) return;

    const confirmed = window.confirm(
      user.isBlocked
        ? `Unblock ${user.name || "this user"}?`
        : `Block ${user.name || "this user"}?`,
    );

    if (!confirmed) return;

    try {
      setActionLoadingId(`block-${userId}`);
      await adminApi.toggleUserBlock(userId);
      await loadUsers(query);
    } catch (err) {
      window.alert(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update user status.",
      );
    } finally {
      setActionLoadingId("");
    }
  };

  const handleDeleteUser = async (user) => {
    const userId = user?._id || user?.id;
    if (!userId) return;

    const confirmed = window.confirm(
      `Delete ${user.name || "this user"} permanently? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setActionLoadingId(`delete-${userId}`);
      await adminApi.deleteUser(userId);
      await loadUsers(query);
    } catch (err) {
      window.alert(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to delete user.",
      );
    } finally {
      setActionLoadingId("");
    }
  };

  const stats = useMemo(() => {
    const total = users.length;
    const blocked = users.filter((user) => user.isBlocked).length;
    const admins = users.filter((user) => user.role === "admin").length;
    const active = total - blocked;

    return { total, blocked, admins, active };
  }, [users]);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        <AdminSectionHeader
          icon={Users}
          title="User Management"
          description="Search, review, block, and remove platform users. This page is designed for day-to-day admin operations and moderation."
          actions={
            <button
              type="button"
              onClick={() => loadUsers(query)}
              className="inline-flex items-center gap-2 rounded-2xl border border-glass-border bg-glass-base px-5 py-3 font-bold text-root-fg transition hover:bg-glass-hover hover:border-brand-500/40"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AdminStatCard
              title="Total Users"
              value={stats.total}
              subtitle="All registered accounts"
              icon={<Users className="w-7 h-7" />}
              accent="brand"
            />
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <AdminStatCard
              title="Active Users"
              value={stats.active}
              subtitle="Currently unblocked"
              icon={<Mail className="w-7 h-7" />}
              accent="cyan"
            />
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <AdminStatCard
              title="Admins"
              value={stats.admins}
              subtitle="Administrative accounts"
              icon={<Users className="w-7 h-7" />}
              accent="green"
            />
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <AdminStatCard
              title="Blocked Users"
              value={stats.blocked}
              subtitle="Restricted from access"
              icon={<ShieldBan className="w-7 h-7" />}
              accent="red"
            />
          </Motion.div>
        </div>

        <Card className="shadow-2xl border-glass-border/40">
          <CardContent className="p-0">
            <div className="flex flex-col gap-4 border-b border-glass-border/40 bg-glass-base/40 p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-root-fg">
                  Platform Users
                </h2>
                <p className="mt-1 text-sm font-medium text-text-muted">
                  Search by name or email, then take moderation actions.
                </p>
              </div>

              <div className="relative w-full lg:w-96">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-subtle" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search users by name or email..."
                  className="w-full rounded-2xl border border-glass-border bg-panel-bg pl-12 pr-4 py-3 text-sm font-medium text-root-fg outline-none transition placeholder:text-text-subtle focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/40"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-220 border-collapse text-left">
                <thead>
                  <tr className="border-b border-glass-border/40 bg-glass-base/20 text-xs uppercase tracking-[0.18em] text-text-subtle">
                    <th className="px-6 py-4 font-bold">User</th>
                    <th className="px-6 py-4 font-bold">Email</th>
                    <th className="px-6 py-4 font-bold">Role</th>
                    <th className="px-6 py-4 font-bold">Joined</th>
                    <th className="px-6 py-4 font-bold">Status</th>
                    <th className="px-6 py-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  <AdminTableState
                    loading={loading}
                    error={error}
                    isEmpty={!loading && !error && users.length === 0}
                    emptyTitle="No users found"
                    emptyDescription="Try a different search term or add users to the platform."
                    colSpan={6}
                  />

                  {!loading &&
                    !error &&
                    users.map((user, index) => {
                      const userId = user?._id || user?.id || String(index);
                      const isBlocking = actionLoadingId === `block-${userId}`;
                      const isDeleting = actionLoadingId === `delete-${userId}`;

                      return (
                        <Motion.tr
                          key={userId}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.03 }}
                          className="border-b border-glass-border/20 last:border-none hover:bg-glass-hover/40"
                        >
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-linear-to-tr from-brand-500 to-cyan-500 text-sm font-black text-white shadow-md">
                                {getInitials(user.name)}
                              </div>
                              <div>
                                <p className="font-bold text-root-fg">
                                  {user.name || "Unnamed User"}
                                </p>
                                <p className="text-xs font-medium text-text-muted">
                                  ID: {userId}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-5">
                            <div className="flex items-center gap-2 text-sm font-medium text-text-muted">
                              <Mail className="h-4 w-4 text-text-subtle" />
                              <span>{user.email || "—"}</span>
                            </div>
                          </td>

                          <td className="px-6 py-5">
                            <span
                              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                                user.role === "admin"
                                  ? "border-brand-500/20 bg-brand-500/10 text-brand-500"
                                  : "border-cyan-500/20 bg-cyan-500/10 text-cyan-500"
                              }`}
                            >
                              {user.role || "user"}
                            </span>
                          </td>

                          <td className="px-6 py-5">
                            <div className="flex items-center gap-2 text-sm font-medium text-text-muted">
                              <Calendar className="h-4 w-4 text-text-subtle" />
                              <span>{formatDate(user.createdAt)}</span>
                            </div>
                          </td>

                          <td className="px-6 py-5">
                            <span
                              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${
                                user.isBlocked
                                  ? "border-red-500/20 bg-red-500/10 text-red-500"
                                  : "border-green-500/20 bg-green-500/10 text-green-500"
                              }`}
                            >
                              {user.isBlocked ? "Blocked" : "Active"}
                            </span>
                          </td>

                          <td className="px-6 py-5">
                            <div className="flex items-center justify-end gap-3">
                              <button
                                type="button"
                                onClick={() => handleToggleBlock(user)}
                                disabled={isBlocking || isDeleting}
                                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                  user.isBlocked
                                    ? "border border-green-500/20 bg-green-500/10 text-green-500 hover:bg-green-500/20"
                                    : "border border-orange-500/20 bg-orange-500/10 text-orange-500 hover:bg-orange-500/20"
                                }`}
                              >
                                <ShieldBan className="h-4 w-4" />
                                {isBlocking
                                  ? "Updating..."
                                  : user.isBlocked
                                    ? "Unblock"
                                    : "Block"}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteUser(user)}
                                disabled={isBlocking || isDeleting}
                                className="inline-flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm font-bold text-red-500 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Trash2 className="h-4 w-4" />
                                {isDeleting ? "Deleting..." : "Delete"}
                              </button>
                            </div>
                          </td>
                        </Motion.tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
