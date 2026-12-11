import { useState } from "react";
import { CreditCard, ShieldCheck } from "lucide-react";
import api from "../api/axios";

type Props = { bookingId: number; amount: number };
type Action = "SUCCESS" | "FAIL" | "CANCEL";
type SandboxOrder = {
  reference: string;
  amount: number;
  status: string;
  provider: string;
  mode: string;
};

export default function RazorpayCheckout({ bookingId, amount }: Props) {
  const [order, setOrder] = useState<SandboxOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const format = (value: number) => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR",
  }).format(value);

  async function submit(action?: Action) {
    if (busy || (action && order?.status !== "CREATED")) return;
    setBusy(true);
    setError("");
    try {
      const response = action && order
        ? await api.post<SandboxOrder>(`/sandbox-orders/reference/${encodeURIComponent(order.reference)}/action`, { action })
        : await api.post<SandboxOrder>(`/sandbox-orders/booking/${bookingId}`);
      if (response.data.provider !== "LOCAL_SANDBOX" || response.data.mode !== "SANDBOX") {
        throw new Error("Unexpected provider");
      }
      setOrder(response.data);
    } catch {
      setError("Sandbox request could not be confirmed. Refresh the order before retrying an outcome.");
    } finally {
      setBusy(false);
    }
  }

  const open = order?.status === "CREATED";
  const button = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-50 dark:border-slate-600";
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-blue-50 p-3 text-blue-600 dark:bg-blue-950"><CreditCard size={22} /></div>
        <div className="flex-1">
          <h3 className="font-semibold">Payment sandbox</h3>
          <p className="text-xs text-slate-500">Local mock checkout · No real money</p>
        </div>
      </div>
      <div className="my-4 flex items-center justify-between border-y border-slate-200 py-4 dark:border-slate-700">
        <span className="text-sm text-slate-500">Test amount</span>
        <span className="text-xl font-semibold">{format(order?.amount ?? amount)}</span>
      </div>
      {order && <div className="mb-3 space-y-1 text-sm" role="status">
        <p>Status: {order.status.replaceAll("_", " ")}</p>
        <p className="break-all text-xs text-slate-500">Test reference: {order.reference}</p>
      </div>}
      {error && <p role="alert" className="mb-3 text-sm text-red-600">{error}</p>}
      {open && !error ? <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={busy} onClick={() => void submit("SUCCESS")}>Simulate success</button>
        <button type="button" className={button} disabled={busy} onClick={() => void submit("FAIL")}>Simulate failure</button>
        <button type="button" className={button} disabled={busy} onClick={() => void submit("CANCEL")}>Cancel test</button>
      </div> : <button type="button" disabled={busy} onClick={() => void submit()} className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Processing…" : error ? "Open sandbox order" : order ? "Start another test" : "Open mock checkout"}
      </button>}
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15}/><span>Test outcomes do not mark invoices paid or contact Razorpay.</span></div>
    </section>
  );
}
