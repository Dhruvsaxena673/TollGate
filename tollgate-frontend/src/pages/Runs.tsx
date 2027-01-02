import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../lib/api.js";
import { useApi } from "../hooks/useApi.js";
import type { Agent, Run, RunStatus } from "../types.js";
import { Badge, ErrorBox, Modal, PageHeader, btnGhost, btnPrimary, inputCls } from "../components/ui.js";

const STATUSES: RunStatus[] = ["running", "waiting_approval", "completed", "failed"];

interface RunsResponse { runs: Run[]; total: number; page: number; pages: number; }

function NewRunForm({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { data: agents } = useApi<Agent[]>("/agents");
  const [agentId, setAgentId] = useState("");
  const [task, setTask] = useState("");
  const [maxCalls, setMaxCalls] = useState("10");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const active = agents?.filter((a) => a.isActive) ?? [];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/runs", {
        agentId: agentId || active[0]?._id,
        task,
        maxToolCalls: Number(maxCalls) || 10,
      });
      navigate(`/runs/${res.data.data._id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <ErrorBox message={error} />
      {agents && active.length === 0 && (
        <p className="text-sm text-amber-700">No active agents yet. Create one on the Agents page first.</p>
      )}
      <select className={inputCls} value={agentId} onChange={(e) => setAgentId(e.target.value)}>
        {active.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
      </select>
      <textarea className={inputCls} rows={4} required placeholder="Task for the agent"
                value={task} onChange={(e) => setTask(e.target.value)} />
      <label className="flex items-center gap-2 text-sm text-slate-600">
        Max tool calls
        <input className={inputCls + " !w-24"} type="number" min={1} max={25}
               value={maxCalls} onChange={(e) => setMaxCalls(e.target.value)} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
        <button className={btnPrimary} disabled={busy || active.length === 0}>{busy ? "Starting…" : "Start run"}</button>
      </div>
    </form>
  );
}

export default function Runs() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [showNew, setShowNew] = useState(false);

  const params = new URLSearchParams({ page: String(page), limit: "10" });
  if (status) params.set("status", status);
  const { data, loading, error, reload } = useApi<RunsResponse>(`/runs?${params.toString()}`);

  return (
    <div>
      <PageHeader
        title="Runs"
        action={
          <div className="flex gap-2">
            <button className={btnGhost} onClick={reload}>Refresh</button>
            <button className={btnPrimary} onClick={() => setShowNew(true)}>+ New run</button>
          </div>
        }
      />
      <div className="mb-3">
        <select className={inputCls + " !w-52"} value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
      </div>

      <ErrorBox message={error} />
      {loading && !data && <p className="text-slate-500">Loading…</p>}
      {data && data.runs.length === 0 && <p className="text-slate-500">No runs yet. Start one.</p>}

      <div className="space-y-2">
        {data?.runs.map((r) => (
          <Link key={r._id} to={`/runs/${r._id}`}
                className="flex flex-wrap items-center gap-3 rounded-lg border bg-white p-3 hover:border-indigo-300">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-800">{r.task}</p>
              <p className="text-xs text-slate-500">
                {r.agent?.name ?? "deleted agent"} · {r.toolCallCount}/{r.maxToolCalls} tool calls ·{" "}
                {new Date(r.createdAt).toLocaleString()}
              </p>
            </div>
            <Badge text={r.status} />
          </Link>
        ))}
      </div>

      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button className={btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className={btnGhost} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {showNew && (
        <Modal title="New run" onClose={() => setShowNew(false)}>
          <NewRunForm onClose={() => setShowNew(false)} />
        </Modal>
      )}
    </div>
  );
}