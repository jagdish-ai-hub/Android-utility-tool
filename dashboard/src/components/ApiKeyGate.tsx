import { FormEvent, ReactNode, useEffect, useState } from "react";
import { getStoredApiKey, setStoredApiKey, clearStoredApiKey, ApiClientError } from "../api/client";
import { listDevices } from "../api/devices";

interface Props {
  children: ReactNode;
}

export function ApiKeyGate({ children }: Props) {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const existing = getStoredApiKey();
    if (!existing) {
      setChecking(false);
      return;
    }
    listDevices()
      .then(() => setUnlocked(true))
      .catch(() => clearStoredApiKey())
      .finally(() => setChecking(false));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      setStoredApiKey(input.trim());
      await listDevices();
      setUnlocked(true);
    } catch (err) {
      clearStoredApiKey();
      if (err instanceof ApiClientError && err.status === 401) {
        setError("Incorrect access key.");
      } else {
        setError("Could not reach the server. Check your connection and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>;
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <form onSubmit={handleSubmit} className="card w-full max-w-sm p-6">
          <h1 className="text-lg font-semibold text-slate-900">Notification Bridge</h1>
          <p className="mt-1 text-sm text-slate-500">Enter the dashboard access key to continue.</p>
          <input
            type="password"
            autoFocus
            className="input mt-4 w-full"
            placeholder="Access key"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={submitting} className="btn-primary mt-4 w-full">
            {submitting ? "Checking…" : "Unlock Dashboard"}
          </button>
        </form>
      </div>
    );
  }

  return <>{children}</>;
}
