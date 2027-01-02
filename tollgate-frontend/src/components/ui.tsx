import type { ReactNode } from "react";

export const inputCls = "w-full rounded-md border border-slate-300 bg-white p-2 text-sm";
export const btnPrimary =
  "rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50";
export const btnGhost = "rounded-md border px-3 py-1.5 text-sm hover:bg-slate-100";
export const btnDanger = "rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50";

const TONES: Record<string, string> = {
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  blue: "bg-blue-100 text-blue-800",
  slate: "bg-slate-200 text-slate-700",
};
const TONE_OF: Record<string, string> = {
  low: "green", medium: "amber", high: "red", blocked: "slate",
  allow: "green", deny: "red", needs_approval: "amber",
  running: "blue", waiting_approval: "amber", completed: "green", failed: "red",
};

export function Badge({ text }: { text: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONES[TONE_OF[text] ?? "slate"]}`}>
      {text.replace(/_/g, " ")}
    </span>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return message ? <p className="rounded bg-red-50 p-2 text-sm text-red-700">{message}</p> : null;
}

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()} // clicks inside must not close it
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}