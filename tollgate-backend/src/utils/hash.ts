import crypto from "crypto";

// sort object keys so the same data always gives the same hash
const stable = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, val]) => [k, stable(val)])
    );
  }
  return v;
};

export const hashPayload = (tool: string, args: unknown) =>
  crypto.createHash("sha256").update(JSON.stringify({ tool, args: stable(args) })).digest("hex");