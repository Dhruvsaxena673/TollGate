import { useState } from "react";
import type { FormEvent } from "react";
import { api, errorMessage } from "../lib/api.js";
import { useApi } from "../hooks/useApi.js";
import type { Policy, Tool, Operator, Decision } from "../types.js";
import { Badge, ErrorBox, Modal, PageHeader, btnDanger, btnGhost, btnPrimary, inputCls } from "../components/ui.js";

const OPS: Record<Operator, string> = {
  eq: "=", neq: "≠", gt: ">", gte: "≥", lt: "<", lte: "≤", contains: "contains",
};
const DECISIONS: Decision[] = ["allow", "needs_approval", "deny"];

interface Row { field: string; operator: Operator; value: string; }

// the form keeps text; before sending we turn "5000" into a number and "true" into a boolean
const parseValue = (raw: string, op: Operator): string | number | boolean => {
  if (op === "contains") return raw;
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw.trim() !== "" && !isNaN(Number(raw))) return Number(raw);
  return raw;
};

function PolicyForm({
  policy, tools, onSaved, onClose,
}: { policy: Policy | null; tools: Tool[]; onSaved: () => void; onClose: () => void }) {
  const [name, setName] = useState(policy?.name ?? "");
  const [tool, setTool] = useState(policy?.tool._id ?? tools[0]?._id ?? "");
  const [decision, setDecision] = useState<Decision>(policy?.decision ?? "needs_approval");
  const [priority, setPriority] = useState(String(policy?.priority ?? 100));
  const [isActive, setIsActive] = useState(policy?.isActive ?? true);
  const [rows, setRows] = useState<Row[]>(
    policy?.conditions.map((c) => ({ field: c.field, operator: c.operator, value: String(c.value) })) ?? []
  );
  const [error, setError] = useState("");

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const body = {
      name, tool, decision, isActive,
      priority: Number(priority) || 100,
      conditions: rows.map((r) => ({ field: r.field, operator: r.operator, value: parseValue(r.value, r.operator) })),
    };
    try {
      if (policy) await api.patch(`/policies/${policy._id}`, body);
      else await api.post("/policies", body);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <ErrorBox message={error} />
      <input className={inputCls} placeholder="Policy name" value={name} onChange={(e) => setName(e.target.value)} required />
      <select className={inputCls} value={tool} onChange={(e) => setTool(e.target.value)}>
        {tools.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
      </select>

      <div>
        <p className="mb-1 text-sm font-medium text-slate-700">
          Conditions <span className="font-normal text-slate-400">(all must match; none = every call)</span>
        </p>
        {rows.map((r, i) => (
          <div key={i} className="mb-1 flex gap-1">
            <input className={inputCls} placeholder="argument, e.g. amount" value={r.field}
                   onChange={(e) => setRow(i, { field: e.target.value })} required />
            <select className={inputCls + " !w-28"} value={r.operator}
                    onChange={(e) => setRow(i, { operator: e.target.value as Operator })}>
              {(Object.keys(OPS) as Operator[]).map((op) => <option key={op} value={op}>{OPS[op]}</option>)}
            </select>
            <input className={inputCls} placeholder="value" value={r.value}
                   onChange={(e) => setRow(i, { value: e.target.value })} required />
            <button type="button" className={btnGhost} onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className={btnGhost} onClick={() => setRows([...rows, { field: "", operator: "gt", value: "" }])}>
          + Add condition
        </button>
      </div>

      <div className="flex gap-2">
        <select className={inputCls} value={decision} onChange={(e) => setDecision(e.target.value as Decision)}>
          {DECISIONS.map((d) => <option key={d} value={d}>{d.replace("_", " ")}</option>)}
        </select>
        <input className={inputCls + " !w-32"} type="number" min={1} title="Lower number is checked first"
               value={priority} onChange={(e) => setPriority(e.target.value)} />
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

export default function Policies() {
  const { data: policies, loading, error, reload } = useApi<Policy[]>("/policies");
  const { data: tools } = useApi<Tool[]>("/tools");
  const [editing, setEditing] = useState<Policy | "new" | null>(null);
  const [actionError, setActionError] = useState("");

  const remove = async (p: Policy) => {
    if (!confirm(`Delete policy "${p.name}"?`)) return;
    try {
      await api.delete(`/policies/${p._id}`);
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  return (
    <div>
      <PageHeader title="Policies" action={<button className={btnPrimary} onClick={() => setEditing("new")}>+ New policy</button>} />
      <p className="mb-4 text-sm text-slate-500">
        When several policies match, <b>deny</b> beats <b>needs approval</b> beats <b>allow</b>.
      </p>
      <ErrorBox message={error || actionError} />
      {loading && <p className="text-slate-500">Loading…</p>}
      <div className="space-y-2">
        {policies?.map((p) => (
          <div key={p._id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-white p-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-800">{p.name}</span>
                {!p.isActive && <span className="text-xs text-slate-400">inactive</span>}
              </div>
              <p className="text-sm text-slate-600">
                <span className="font-mono">{p.tool.name}</span>
                {p.conditions.length === 0
                  ? " · every call"
                  : " · when " + p.conditions.map((c) => `${c.field} ${OPS[c.operator]} ${c.value}`).join(" and ")}
                {" · priority " + p.priority}
              </p>
            </div>
            <Badge text={p.decision} />
            <button className={btnGhost} onClick={() => setEditing(p)}>Edit</button>
            <button className={btnDanger} onClick={() => remove(p)}>Delete</button>
          </div>
        ))}
      </div>
      {editing && tools && (
        <Modal title={editing === "new" ? "New policy" : "Edit policy"} onClose={() => setEditing(null)}>
          <PolicyForm
            policy={editing === "new" ? null : editing}
            tools={tools}
            onClose={() => setEditing(null)}
            onSaved={() => { setEditing(null); reload(); }}
          />
        </Modal>
      )}
    </div>
  );
}