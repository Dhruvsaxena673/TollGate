import { useState } from "react";
import type { FormEvent } from "react";
import { api, errorMessage } from "../lib/api.js";
import { useApi } from "../hooks/useApi.js";
import type { Agent, Tool } from "../types.js";
import { Badge, ErrorBox, Modal, PageHeader, btnDanger, btnGhost, btnPrimary, inputCls } from "../components/ui.js";

function AgentForm({
  agent, tools, onSaved, onClose,
}: { agent: Agent | null; tools: Tool[]; onSaved: () => void; onClose: () => void }) {
  const [name, setName] = useState(agent?.name ?? "");
  const [instructions, setInstructions] = useState(agent?.instructions ?? "");
  const [selected, setSelected] = useState<string[]>(agent?.allowedTools.map((t) => t._id) ?? []);
  const [isActive, setIsActive] = useState(agent?.isActive ?? true);
  const [error, setError] = useState("");

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const body = { name, instructions, allowedTools: selected, isActive };
    try {
      if (agent) await api.patch(`/agents/${agent._id}`, body);
      else await api.post("/agents", body);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <ErrorBox message={error} />
      <input className={inputCls} placeholder="Agent name" value={name} onChange={(e) => setName(e.target.value)} required />
      <textarea
        className={inputCls} rows={5} required
        placeholder="Instructions (what this agent is and how it should behave)"
        value={instructions} onChange={(e) => setInstructions(e.target.value)}
      />
      <div>
        <p className="mb-1 text-sm font-medium text-slate-700">Allowed tools</p>
        <div className="space-y-1">
          {tools.map((t) => (
            <label key={t._id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={selected.includes(t._id)} onChange={() => toggle(t._id)} />
              <span className="font-mono">{t.name}</span>
              <Badge text={t.riskLevel} />
            </label>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
        <button className={btnPrimary}>Save</button>
      </div>
    </form>
  );
}

export default function Agents() {
  const { data: agents, loading, error, reload } = useApi<Agent[]>("/agents");
  const { data: tools } = useApi<Tool[]>("/tools");
  const [editing, setEditing] = useState<Agent | "new" | null>(null);
  const [actionError, setActionError] = useState("");

  const remove = async (a: Agent) => {
    if (!confirm(`Delete agent "${a.name}"?`)) return;
    try {
      await api.delete(`/agents/${a._id}`);
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  return (
    <div>
      <PageHeader title="Agents" action={<button className={btnPrimary} onClick={() => setEditing("new")}>+ New agent</button>} />
      <ErrorBox message={error || actionError} />
      {loading && <p className="text-slate-500">Loading…</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {agents?.map((a) => (
          <div key={a._id} className="rounded-lg border bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">{a.name}</h3>
              {!a.isActive && <span className="text-xs text-slate-400">inactive</span>}
            </div>
            <p className="mt-1 line-clamp-3 text-sm text-slate-600">{a.instructions}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {a.allowedTools.map((t) => (
                <span key={t._id} className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs">{t.name}</span>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button className={btnGhost} onClick={() => setEditing(a)}>Edit</button>
              <button className={btnDanger} onClick={() => remove(a)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      {editing && tools && (
        <Modal title={editing === "new" ? "New agent" : "Edit agent"} onClose={() => setEditing(null)}>
          <AgentForm
            agent={editing === "new" ? null : editing}
            tools={tools.filter((t) => t.isEnabled)}
            onClose={() => setEditing(null)}
            onSaved={() => { setEditing(null); reload(); }}
          />
        </Modal>
      )}
    </div>
  );
}