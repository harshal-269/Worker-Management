import type { BookingStatus } from "../types/shared";
import { CheckCircle2, Circle, Clock } from "lucide-react";

const steps: { status: BookingStatus; label: string }[] = [
  { status: "PENDING", label: "Request received" },
  { status: "ACCEPTED", label: "Job accepted" },
  { status: "IN_PROGRESS", label: "Work in progress" },
  { status: "COMPLETED", label: "Service completed" },
];

export default function JobProgress({ status }: { status: BookingStatus }) {
  const current = steps.findIndex(step => step.status === status);
  return <section className="mt-5 rounded-2xl border border-slate-200 p-4">
    <h3 className="font-bold text-slate-900">Job progress</h3>
    {current < 0 ? <p className="mt-3 text-sm text-slate-600">{status === "CANCELLED" ? "Job cancelled" : status === "REJECTED" ? "Job rejected" : "Status unavailable"}</p> : <ol className="mt-4 grid gap-3 sm:grid-cols-2">
      {steps.map((step, index) => <li key={step.status} aria-current={index === current ? "step" : undefined} className="flex items-center gap-2 text-sm text-slate-700">
        {index < current || (index === current && status === "COMPLETED") ? <CheckCircle2 size={18} className="shrink-0 text-emerald-600" /> : index === current ? <Clock size={18} className="shrink-0 text-blue-600" /> : <Circle size={18} className="shrink-0 text-slate-400" />}
        <span>{step.label}{index === current ? " (current)" : ""}</span>
      </li>)}
    </ol>}
    {status === "COMPLETED" && <p className="mt-3 text-xs text-slate-500">Service completion is separate from bill approval and payment.</p>}
  </section>;
}
