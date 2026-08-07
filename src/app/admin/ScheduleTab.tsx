"use client";

import { useState, useEffect } from "react";
import { Clock, Sparkles, Loader2, RefreshCw, BarChart3 } from "lucide-react";

interface SchedulerStatus {
  dailyLimit: number;
  todayGenerated: number;
  todayStats: {
    total: number;
    succeeded: number;
    failed: number;
    byCategory: Record<string, number>;
  };
  queueStatus: {
    pending: number;
    running: number;
    completed: number;
    failed: number;
  };
}

export function ScheduleTab() {
  const [status, setStatus] = useState<SchedulerStatus | null>(null);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");

  const fetchStatus = () => {
    fetch("/api/admin/scheduler")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => {});
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleRunCycle = async () => {
    setRunning(true);
    setMessage("Running daily generation cycle...");
    try {
      const res = await fetch("/api/admin/scheduler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run-cycle" }),
      });
      const data = await res.json();
      setMessage(
        `Cycle complete: ${data.scheduled} scheduled, ${data.completed} succeeded, ${data.failed} failed`,
      );
      fetchStatus();
    } catch {
      setMessage("Failed to run cycle");
    }
    setRunning(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-fg flex items-center gap-2">
        <Clock size={24} className="text-accent" />
        Generation Schedule
      </h1>

      {/* Daily Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Daily Limit", value: status?.dailyLimit ?? "—", tile: "from-accent/25 to-accent-dim/15", iconColor: "text-accent" },
          { label: "Generated Today", value: status?.todayGenerated ?? 0, tile: "from-success/25 to-accent-dim/15", iconColor: "text-success" },
          { label: "Queue Pending", value: status?.queueStatus.pending ?? 0, tile: "from-warning/25 to-accent-dim/15", iconColor: "text-warning" },
          { label: "Queue Failed", value: status?.queueStatus.failed ?? 0, tile: "from-danger/25 to-accent-dim/15", iconColor: "text-danger" },
        ].map((stat, i) => (
          <div key={i} className="glass rounded-panel p-5">
            <div className={`w-10 h-10 rounded-card bg-gradient-to-br ${stat.tile} flex items-center justify-center mb-3`}>
              <span className={stat.iconColor}><BarChart3 size={20} /></span>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-fg">{stat.value}</p>
            <p className="text-xs text-fg-muted">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* By Category */}
      {status?.todayStats.byCategory &&
        Object.keys(status.todayStats.byCategory).length > 0 && (
          <div className="glass rounded-panel p-6">
            <h3 className="text-base font-semibold text-fg mb-4 flex items-center gap-2">
              <BarChart3 size={16} className="text-accent" />
              Today&apos;s Generation by Category
            </h3>
            <div className="space-y-2">
              {Object.entries(status.todayStats.byCategory).map(([category, count]) => (
                <div key={category} className="flex items-center justify-between px-4 py-3 rounded-card bg-surface">
                  <span className="text-sm text-fg-secondary">{category}</span>
                  <span className="text-sm text-fg font-medium">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Controls */}
      <div className="glass rounded-panel p-6">
        <h3 className="text-base font-semibold text-fg mb-4 flex items-center gap-2">
          <Sparkles size={16} className="text-accent" />
          Generation Controls
        </h3>
        <p className="text-sm text-fg-secondary mb-4">
          Trigger the daily generation cycle. This will queue AI wallpaper generation
          jobs for each active category and process them immediately.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRunCycle}
            disabled={running}
            className="btn-primary px-6 py-2.5 rounded-full text-white font-medium flex items-center gap-2 disabled:opacity-50"
          >
            {running ? (
              <><Loader2 size={16} className="animate-spin" /> Running...</>
            ) : (
              <><Sparkles size={16} /> Run Daily Cycle</>
            )}
          </button>
          <button
            onClick={async () => {
              try {
                await fetch("/api/admin/scheduler", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "retry" }),
                });
                fetchStatus();
              } catch {}
            }}
            className="px-4 py-2.5 rounded-card bg-raised text-fg-secondary hover:bg-overlay transition flex items-center gap-2 text-sm"
          >
            <RefreshCw size={14} /> Retry Failed
          </button>
        </div>
        {message && (
          <p className="mt-4 text-sm text-fg-secondary">{message}</p>
        )}
      </div>

      {/* Queue Status */}
      <div className="glass rounded-panel p-6">
        <h3 className="text-base font-semibold text-fg mb-4">Job Queue Status</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Pending", value: status?.queueStatus.pending ?? 0, color: "text-warning" },
            { label: "Running", value: status?.queueStatus.running ?? 0, color: "text-accent" },
            { label: "Completed", value: status?.queueStatus.completed ?? 0, color: "text-success" },
            { label: "Failed", value: status?.queueStatus.failed ?? 0, color: "text-danger" },
          ].map((item) => (
            <div key={item.label} className="px-4 py-3 rounded-card bg-surface text-center">
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-xs text-fg-muted">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
