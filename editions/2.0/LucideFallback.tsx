import { Circle } from "lucide-react";

// Vite exposes DEV, while Node-based renderers use NODE_ENV.
declare const process: { env: { NODE_ENV?: string } };
const development =
  (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV ??
  (typeof process !== "undefined" && process.env.NODE_ENV === "development");
const warned = new Set<string>();

export function missingIcon(name: string, alias?: string) {
  if (development && !warned.has(name)) {
    warned.add(name);
    const source = alias ? ` for alias "${alias}"` : "";
    console.warn(`[Zerone] Missing Lucide icon "${name}"${source}. Using Circle as fallback.`);
  }
  return Circle;
}
