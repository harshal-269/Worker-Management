import { CalendarDays, MapPin, UserRound } from "lucide-react";
import { bookingReference, bookingSchedule } from "../utils/bookingDisplay";

type Order = { id: number; serviceName?: string; scheduledAt?: string; address?: string; problemDescription?: string; customerName?: string | null; workerName?: string | null };
export default function OrderIdentity({ order, worker = false }: { order: Order; worker?: boolean }) {
  const person = (worker ? order.customerName : order.workerName)?.trim();
  return <div className="min-w-0 space-y-3">
    <div><p className="text-xs font-semibold tracking-wide text-blue-700">{bookingReference(order.id)}</p><h3 className="mt-1 break-words text-lg font-bold text-slate-900">{order.serviceName || "Service order"}</h3></div>
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700"><UserRound size={20}/></span>
      <div className="min-w-0"><p className="text-xs text-slate-500">{worker ? "Customer" : "Assigned worker"}</p><p className="break-words font-semibold text-slate-900">{person || "Name unavailable"}</p></div>
    </div>
    <div className="space-y-2 text-sm text-slate-600"><p className="flex items-start gap-2"><CalendarDays size={16} className="mt-0.5 shrink-0"/><span>{bookingSchedule(order.scheduledAt)}</span></p><p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0"/><span className="break-words">{order.address?.trim() || "Service address unavailable"}</span></p></div>
    <div className="rounded-xl border border-slate-200 p-3"><p className="text-xs font-semibold text-slate-500">Requested work</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{order.problemDescription?.trim() || "No work description provided"}</p></div>
  </div>;
}
