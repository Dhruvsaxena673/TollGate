import { useState } from "react";
import { api, errorMessage } from "../lib/api.js";
import { useApi } from "../hooks/useApi.js";
import type { Tool, RiskLevel } from "../types.js";
import { Badge, ErrorBox, PageHeader, inputCls } from "../components/ui.js";

const RISKS: RiskLevel[] = ["low", "medium", "high", "blocked"];

export default function Tools() {
  const { data: tools, loading, error, reload } = useApi<Tool[]>("/tools");
  const [actionError, setActionError] = useState("");

  const update = async (id: string, patch: Partial<Tool>) => {
    setActionError("");
    try {
      await api.patch(`/tools/${id}`, patch);
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  return (
    <div>
      <PageHeader title="Tools" />
      <p className="mb-4 text-sm text-slate-500">
        Tools come from code (<code>npm run seed:tools</code>). Here you control how risky each one is and
        whether it is on. <b>blocked</b> means it is always denied.
      </p>
      <ErrorBox message={error || actionError} />
      {loading && <p className="text-slate-500">Loading…</p>}
      <div className="mt-2 overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Description</th>
              <th className="p-3">Risk</th>
              <th className="p-3">Enabled</th>
            </tr>
          </thead>
          <tbody>
            {tools?.map((t) => (
              <tr key={t._id} className="border-t">
                <td className="p-3 font-mono">{t.name}</td>
                <td className="p-3 text-slate-600">{t.description}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <Badge text={t.riskLevel} />
                    <select
                      className={inputCls + " !w-auto"}
                      value={t.riskLevel}
                      onChange={(e) => update(t._id, { riskLevel: e.target.value as RiskLevel })}
                    >
                      {RISKS.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                </td>
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={t.isEnabled}
                    onChange={(e) => update(t._id, { isEnabled: e.target.checked })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}