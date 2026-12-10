import { apiError } from "../../utils/apiError";
import { WorkspacePagination } from "../../components/WorkspacePagination";
import { useWorkspacePagination } from "../../hooks/useWorkspacePagination";
import PaymentPanel from "../../components/PaymentPanel";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  Receipt,
  Clock,
  AlertCircle,
  ShieldCheck,
  XCircle,
  FileText,
  ArrowRight,
} from "lucide-react";
import api from "../../api/axios";
import type { Booking } from "../CustomerDashboard";

const formatStatus = (status?: string | null) =>
  (status ?? "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

type CustomerBillStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED";

type CustomerBillCharge = {
  id: number;
  name: string;
  description?: string | null;
  amount: number;
};

type CustomerBookingBill = {
  bookingId: number;
  visitingCharge: number | null;
  charges: CustomerBillCharge[];
  additionalChargesTotal: number;
  totalAmount: number;
  billingStatus: CustomerBillStatus | null;
  rejectionReason?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
};

const currency = (amount: number | null | undefined) =>
  `₹${Number(amount ?? 0).toFixed(2)}`;

export default function CustomerBills({
  bookings,
}: {
  bookings: Booking[];
}) {
  const [bills, setBills] = useState<
    Record<number, CustomerBookingBill>
  >({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionBookingId, setActionBookingId] = useState<number | null>(
    null,
  );
  const [rejectingBookingId, setRejectingBookingId] = useState<
    number | null
  >(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionError, setActionError] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState("ALL");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const eligibleBookings = useMemo(
    () => bookings.filter((booking) => booking.status === "COMPLETED"),
    [bookings],
  );

  const loadBills = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all(
        eligibleBookings.map(async (booking) => {
          try {
            const response = await api.get<CustomerBookingBill>(
              `/bookings/${booking.id}/bill`,
            );
            return [booking.id, response.data] as const;
          } catch (requestError) {
            console.error(
              `Unable to load bill for booking ${booking.id}:`,
              requestError,
            );
            return null;
          }
        }),
      );

      const nextBills: Record<number, CustomerBookingBill> = {};

      for (const result of results) {
        if (result) nextBills[result[0]] = result[1];
      }

      setBills(nextBills);
      if (results.some(result => result === null)) setError("Some bills could not be loaded. Refresh to try again.");
    } catch (requestError) {
      console.error("Unable to load customer bills:", requestError);
      setError("Unable to load bills. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, [eligibleBookings]);

  useEffect(() => {
    const initial = window.setTimeout(() => { void loadBills(); }, 0);
    return () => window.clearTimeout(initial);
  }, [loadBills]);

  const approveBill = async (bookingId: number) => {
    if (actionBookingId !== null) return;

    setActionBookingId(bookingId);
    setActionError("");

    try {
      await api.put(`/bookings/${bookingId}/bill/approve`);
      await loadBills();
    } catch (requestError: unknown) {
      console.error("Unable to approve bill:", requestError);

      setActionError(
        apiError(requestError) ||
          "Unable to approve this bill. Please try again.",
      );
    } finally {
      setActionBookingId(null);
    }
  };

  const rejectBill = async () => {
    if (rejectingBookingId === null || actionBookingId !== null) return;

    const reason = rejectionReason.trim();

    if (!reason) {
      setActionError("Please enter a reason before rejecting the bill.");
      return;
    }

    const bookingId = rejectingBookingId;

    setActionBookingId(bookingId);
    setActionError("");

    try {
      await api.put(`/bookings/${bookingId}/bill/reject`, { reason });

      setRejectingBookingId(null);
      setRejectionReason("");

      await loadBills();
    } catch (requestError: unknown) {
      console.error("Unable to reject bill:", requestError);

      setActionError(
        apiError(requestError) ||
          "Unable to reject this bill. Please try again.",
      );
    } finally {
      setActionBookingId(null);
    }
  };

  const visibleBills = eligibleBookings
    .map((booking) => ({
      booking,
      bill: bills[booking.id],
    }))
    .filter(({ bill }) => bill && bill.billingStatus !== "DRAFT" && bill.billingStatus !== null)
    .sort((a,b) => Number(b.bill.billingStatus === "PENDING_APPROVAL") - Number(a.bill.billingStatus === "PENDING_APPROVAL") || b.booking.id - a.booking.id);

  const getStatusStyle = (status: CustomerBillStatus | null) => {
    switch (status) {
      case "PENDING_APPROVAL":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "APPROVED":
        return "bg-blue-50 text-emerald-700 border-emerald-200";
      case "REJECTED":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  const pendingCount = visibleBills.filter(
    ({ bill }) => bill?.billingStatus === "PENDING_APPROVAL",
  ).length;

  const approvedCount = visibleBills.filter(
    ({ bill }) => bill?.billingStatus === "APPROVED",
  ).length;

  const totalBilled = visibleBills.reduce(
    (total, { bill }) => total + Number(bill?.totalAmount ?? 0),
    0,
  );

  const matchingBills = visibleBills.filter(({booking,bill}) => (invoiceFilter === "ALL" || bill.billingStatus === invoiceFilter) && `${booking.serviceName} ${booking.workerName ?? ""} ${booking.accountBookingNumber ?? booking.id}`.toLowerCase().includes(invoiceSearch.trim().toLowerCase()));

  const pagination = useWorkspacePagination(matchingBills, invoiceFilter + "|" + invoiceSearch);

  return (
    <div id="my-bills" className="lw-workspace scroll-mt-24 space-y-5">
      {/* Header */}
      <section className="studio-intro relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700 p-6 studio-intro-ink shadow-none shadow-blue-900/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 right-36 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border studio-intro-line studio-intro-soft px-3 py-1.5 text-xs font-semibold studio-intro-ink">
              <Receipt size={14} />
              Billing & approvals
            </div>

            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              My Bills
            </h2>

            <p className="mt-2 max-w-lg text-sm leading-6 studio-intro-ink">
              Review itemized bills from your service professionals and
              approve or request corrections before payment.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadBills()}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border studio-intro-line studio-intro-soft px-5 py-3 text-sm font-bold studio-intro-ink transition studio-intro-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh bills
          </button>
        </div>

        <div className="relative mt-7 grid grid-cols-1 gap-3 border-t studio-intro-line pt-5 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium studio-intro-ink">
              Total billed
            </p>
            <p className="mt-1 text-xl font-semibold">
              {currency(totalBilled)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium studio-intro-ink">
              Awaiting approval
            </p>
            <p className="mt-1 text-xl font-semibold">{pendingCount}</p>
          </div>

          <div>
            <p className="text-xs font-medium studio-intro-ink">
              Approved bills
            </p>
            <p className="mt-1 text-xl font-semibold">{approvedCount}</p>
          </div>
        </div>
      </section>

      {/* Error messages */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{actionError}</p>
        </div>
      )}

      {/* Section heading */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">
            Your invoices
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Bills submitted for your completed bookings.
          </p>
        </div>

        <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
          {visibleBills.length} bills
        </span>
      </div>

      <div className="lw-toolbar">
        <input aria-label="Search invoices" placeholder="Search service, worker or booking" value={invoiceSearch} onChange={e=>setInvoiceSearch(e.target.value)} />
        <select aria-label="Invoice status" value={invoiceFilter} onChange={e=>setInvoiceFilter(e.target.value)}><option value="ALL">All invoices</option><option value="PENDING_APPROVAL">Awaiting approval</option><option value="APPROVED">Approved</option><option value="REJECTED">Needs revision</option></select>
      </div>
      {/* Loading */}
      {loading && visibleBills.length === 0 ? (
        <div className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="h-5 w-44 rounded bg-slate-200" />
              <div className="mt-4 h-3 w-60 rounded bg-slate-100" />
              <div className="mt-7 space-y-3">
                <div className="h-10 rounded-xl bg-slate-100" />
                <div className="h-10 rounded-xl bg-slate-100" />
                <div className="h-14 rounded-xl bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleBills.length === 0 ? (
        /* Empty state */
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-emerald-700">
            <ClipboardList size={30} />
          </div>

          <h3 className="mt-5 text-xl font-semibold text-slate-900">
            No bills to review yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Once your service professional completes a job and submits
            the final bill, it will appear here for your review.
          </p>
        </div>
      ) : (
        /* Bill cards */
        <div className="lw-record-list">
          {matchingBills.length === 0 && <p className="lw-empty">No invoices match your filters.</p>}
          {pagination.items.map(({ booking, bill }) => (
            <article
              key={booking.id}
              className="lw-invoice lw-record overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-none transition duration-200 hover:border-blue-200 hover:shadow-none"
            >
              {/* Bill heading */}
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-emerald-700">
                    <FileText size={23} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-slate-900">
                      {booking.serviceName}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Booking #{booking.accountBookingNumber ?? booking.id}
                    </p>

                    <p className="mt-1 text-xs font-medium text-slate-400">
                      {booking.workerName ||
                        `Worker #${booking.workerId}`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                    bill.billingStatus,
                  )}`}
                >
                  {bill.billingStatus === "APPROVED" ? (
                    <CheckCircle2 size={14} />
                  ) : bill.billingStatus === "REJECTED" ? (
                    <XCircle size={14} />
                  ) : (
                    <Clock size={14} />
                  )}

                  {formatStatus(bill.billingStatus)}
                </span>
                <strong className="text-sm tabular-nums">{currency(bill.totalAmount)}</strong>
                <button type="button" className="lw-secondary" aria-expanded={expandedId === booking.id} onClick={()=>setExpandedId(expandedId === booking.id ? null : booking.id)}>{expandedId === booking.id ? "Close invoice" : bill.billingStatus === "PENDING_APPROVAL" ? "Review & approve" : bill.billingStatus === "APPROVED" ? "View invoice & payment" : "View invoice"}</button>
                </div>
              </div>

              {/* Bill breakdown */}
              {expandedId === booking.id && <div className="p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                  <Receipt size={17} className="text-emerald-700" />
                  <h4 className="text-sm font-semibold text-slate-800">
                    Bill breakdown
                  </h4>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-slate-500">
                      Visiting charge
                    </span>
                    <span className="font-semibold text-slate-900">
                      {currency(bill.visitingCharge)}
                    </span>
                  </div>

                  {bill.charges?.map((charge) => (
                    <div
                      key={charge.id}
                      className="flex justify-between gap-4 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">
                          {charge.name}
                        </p>

                        {charge.description && (
                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            {charge.description}
                          </p>
                        )}
                      </div>

                      <span className="shrink-0 font-semibold text-slate-900">
                        {currency(charge.amount)}
                      </span>
                    </div>
                  ))}

                  <div className="flex justify-between gap-4 border-t border-dashed border-slate-200 pt-4 text-sm">
                    <span className="font-semibold text-slate-600">
                      Additional charges
                    </span>
                    <span className="font-semibold text-slate-900">
                      {currency(bill.additionalChargesTotal)}
                    </span>
                  </div>

                  {/* Total */}
                  <div className="flex items-center justify-between gap-4 rounded-2xl bg-blue-50 p-4 sm:p-5">
                    <div>
                      <p className="text-sm font-semibold text-emerald-950">
                        Total amount
                      </p>
                      <p className="mt-1 text-xs text-emerald-700">
                        Final bill amount
                      </p>
                    </div>

                    <p className="text-xl font-semibold text-emerald-800 sm:text-2xl">
                      {currency(bill.totalAmount)}
                    </p>
                  </div>
                </div>

                {/* Rejection information */}
                {bill.billingStatus === "REJECTED" &&
                  bill.rejectionReason && (
                    <div className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4">
                      <div className="flex items-center gap-2">
                        <AlertCircle
                          size={17}
                          className="text-red-600"
                        />
                        <p className="text-sm font-bold text-red-800">
                          Previous rejection reason
                        </p>
                      </div>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-red-700">
                        {bill.rejectionReason}
                      </p>

                      <p className="mt-3 text-xs text-red-600">
                        The worker can revise and submit the bill again.
                      </p>
                    </div>
                  )}

                {/* Approval actions */}
                {bill.billingStatus === "PENDING_APPROVAL" && <div className="lw-review-note"><strong>Action required</strong><p>Review the itemized charges above. Approve to unlock payment, or request a correction.</p></div>}
                {bill.billingStatus === "PENDING_APPROVAL" && (
                  <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingBookingId(booking.id);
                        setRejectionReason("");
                        setActionError("");
                      }}
                      disabled={actionBookingId !== null}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <XCircle size={16} />
                      Request correction
                    </button>

                    <button
                      type="button"
                      onClick={() => void approveBill(booking.id)}
                      disabled={actionBookingId !== null}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-none transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {actionBookingId === booking.id ? (
                        <>
                          <RefreshCw
                            size={16}
                            className="animate-spin"
                          />
                          Processing...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={16} />
                          Approve bill
                        </>
                      )}
                    </button>
                  </div>
                )}

                {bill.billingStatus === "APPROVED" && <PaymentPanel key={booking.id} bookingId={booking.id} total={bill.totalAmount} />}
                {/* Approved message */}
                {bill.billingStatus === "APPROVED" && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-100 bg-blue-50 p-4">
                    <ShieldCheck
                      size={20}
                      className="mt-0.5 shrink-0 text-emerald-700"
                    />
                    <div>
                      <p className="text-sm font-bold text-emerald-800">
                        Bill approved successfully
                      </p>
                      <p className="mt-1 text-xs leading-5 text-emerald-700">
                        Your invoice is approved. Manage its payment above.
                      </p>
                    </div>
                  </div>
                )}
              </div>}
            </article>
          ))}
          <WorkspacePagination {...pagination} />
        </div>
      )}

      {/* Reject bill modal */}
      {rejectingBookingId !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => {
            if (actionBookingId === null) {
              setRejectingBookingId(null);
              setRejectionReason("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-customer-bill-title"
            className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-none sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <XCircle size={25} />
            </div>

            <h2
              id="reject-customer-bill-title"
              className="mt-5 text-xl font-semibold text-slate-900"
            >
              Reject bill
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Rejecting bill for booking #{rejectingBookingId}. Explain
              what needs to be corrected so the worker can revise and
              resubmit it.
            </p>

            <label
              htmlFor="customer-bill-rejection-reason"
              className="mt-6 block text-sm font-bold text-slate-700"
            >
              Reason for rejection
            </label>

            <textarea
              id="customer-bill-rejection-reason"
              value={rejectionReason}
              onChange={(event) => {
                setRejectionReason(event.target.value);
                setActionError("");
              }}
              maxLength={1000}
              rows={4}
              placeholder="Describe what needs to be corrected..."
              className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />

            <p className="mt-2 text-right text-xs text-slate-400">
              {rejectionReason.length}/1000
            </p>

            {actionError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {actionError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={actionBookingId !== null}
                onClick={() => {
                  setRejectingBookingId(null);
                  setRejectionReason("");
                }}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Keep bill
              </button>

              <button
                type="button"
                onClick={() => void rejectBill()}
                disabled={
                  actionBookingId !== null || !rejectionReason.trim()
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionBookingId === rejectingBookingId ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Confirm rejection
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
