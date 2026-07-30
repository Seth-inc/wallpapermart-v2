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
      <h1 className="text-2xl font-bold text-white flex items-center gap-2">
        <Clock size={24} />
        Generation Schedule
      </h1>

      {/* Daily Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Daily Limit", value: status?.dailyLimit ?? "—", color: "from-blue-500 to-cyan-500" },
          { label: "Generated Today", value: status?.todayGenerated ?? 0, color: "from-green-500 to-emerald-500" },
          { label: "Queue Pending", value: status?.queueStatus.pending ?? 0, color: "from-yellow-500 to-orange-500" },
          { label: "Queue Failed", value: status?.queueStatus.failed ?? 0, color: "from-red-500 to-pink-500" },
        ].map((stat, i) => (
          <div key={i} className="glass rounded-xl p-5">
            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center text-white mb-3`}>
              <BarChart3 size={20} />
            </div>
            <p className="text-2xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* By Category */}
      {status?.todayStats.byCategory &&
        Object.keys(status.todayStats.byCategory).length > 0 && (
          <div className="glass rounded-xl p-6">
            <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <BarChart3 size={16} />
              Today&apos;s Generation by Category
            </h3>
            <div className="space-y-2">
              {Object.entries(status.todayStats.byCategory).map(([category, count]) => (
                <div key={category} className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/3">
                  <span className="text-sm text-slate-300">{category}</span>
                  <span className="text-sm text-white font-medium">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Controls */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Sparkles size={16} className="text-neon-purple" />
          Generation Controls
        </h3>
        <p className="text-sm text-slate-400 mb-4">
          Trigger the daily generation cycle. This will queue AI wallpaper generation
          jobs for each active category and process them immediately.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRunCycle}
            disabled={running}
            className="btn-primary px-6 py-2.5 rounded-xl text-white font-medium flex items-center gap-2 disabled:opacity-50"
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
            className="px-4 py-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition flex items-center gap-2 text-sm"
          >
            <RefreshCw size={14} /> Retry Failed
          </button>
        </div>
        {message && (
          <p className="mt-4 text-sm text-slate-400">{message}</p>
        )}
      </div>

      {/* Queue Status */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-base font-semibold text-white mb-4">Job Queue Status</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Pending", value: status?.queueStatus.pending ?? 0, color: "text-yellow-400" },
            { label: "Running", value: status?.queueStatus.running ?? 0, color: "text-blue-400" },
            { label: "Completed", value: status?.queueStatus.completed ?? 0, color: "text-green-400" },
            { label: "Failed", value: status?.queueStatus.failed ?? 0, color: "text-red-400" },
          ].map((item) => (
            <div key={item.label} className="px-4 py-3 rounded-lg bg-white/3 text-center">
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-xs text-slate-500">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
