import { bookingReference } from "../utils/bookingDisplay";

import {
  downloadInvoice,
  downloadReceipt,
} from "../utils/paymentDocuments";

import { useCallback, useEffect, useRef, useState } from "react";


import {
  
  WorkspacePagination } from "./WorkspacePagination";
import { useWorkspacePagination } from "../hooks/useWorkspacePagination";



import { isAxiosError } from "axios";

import {
  Wallet,
  Receipt,
  RefreshCw,
  CreditCard,
  Banknote,
} from "lucide-react";

import api from "../api/axios";
import RazorpayCheckout from "./RazorpayCheckout";

// ================================
// TYPES
// ================================

type Payment = {
  bookingId: number;
  amount: number;
  method: string;
  status: string;
  reference: string;
  updatedAt: string;
};

type PaymentPanelProps = {
  bookingId: number;
  worker?: boolean;
  total?: number;
};

// ================================
// UTILITIES
// ================================

const money = (n: number) =>
  `₹${Number(n).toFixed(2)}`;

const method = (p: Payment) =>
  p.method === "DEMO_UPI"
    ? "Demo UPI"
    : p.method === "CASH"
      ? "Cash"
      : p.method;

const message = (e: unknown) =>
  isAxiosError(e) &&
  typeof e.response?.data?.message === "string"
    ? e.response.data.message
    : "Request failed. Please retry.";

const primary =
  "rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50";

const secondary =
  "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50";

// ================================
// PAYMENT STATUS
// ================================

function Status({ status }: { status: string }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        status === "PAID"
          ? "bg-emerald-100 text-emerald-800"
          : status === "FAILED"
            ? "bg-red-100 text-red-800"
            : "bg-amber-100 text-amber-800"
      }`}
    >
      {status === "PAID"
        ? "Recorded (test)"
        : status === "FAILED"
          ? "Failed"
          : status === "CANCELLED"
            ? "Cancelled"
            : status === "UNPAID"
              ? "Unpaid"
              : "Pending"}
    </span>
  );
}

// ================================
// PDF RECEIPT
// ================================

function receipt(p: Payment) {
  downloadReceipt({
    bookingId: p.bookingId,
    amount: p.amount,
    reference: p.reference,
    method: method(p),
    date: p.updatedAt,
  });
}

// ================================
// PAYMENT PANEL
// ================================

export default function PaymentPanel({
  bookingId,
  worker = false,
  total,
}: PaymentPanelProps) {
  const [p, setP] = useState<Payment>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [revision, setRevision] = useState(0);
  const actionLock = useRef(false);

  // ================================
  // LOAD PAYMENT
  // ================================

  useEffect(() => {
    let active = true;

    setBusy(true);
    setLoaded(false);
    setError("");
    setP(undefined);

    api
      .get(`/payments/${bookingId}`)
      .then((r) => {
        if (active) {
          setP(r.data.payment);
          setLoaded(true);
        }
      })
      .catch((e) => {
        if (active) {
          setError(message(e));
        }
      })
      .finally(() => {
        if (active) {
          setBusy(false);
        }
      });

    return () => {
      active = false;
    };
  }, [bookingId, revision]);

  // ================================
  // PAYMENT ACTIONS
  // ================================

  async function act(action: string) {
  if (actionLock.current || busy || !loaded) {
    return;
  }

  actionLock.current = true;
  setBusy(true);
  setError("");

  try {
    const r = await api.post<Payment>(
      `/payments/${bookingId}`,
      {
        action,
        reference: p?.reference,
      }
    );

    setP(r.data);
  } catch (e) {
    setError(message(e));
  } finally {
    actionLock.current = false;
    setBusy(false);
  }
}

  const button = (
    label: string,
    action: string,
    main = true
  ) => (
    <button
      type="button"
      disabled={busy}
      onClick={() => void act(action)}
      className={main ? primary : secondary}
    >
      {label}
    </button>
  );

  // ================================
  // PAYMENT AVAILABILITY
  // ================================

  const canStartPayment =
    !worker &&
    loaded &&
    !busy &&
    (!p || ["FAILED", "CANCELLED"].includes(p.status));

  const invoiceAmount = Number(
    p?.amount ?? total ?? 0
  );

  const showRazorpay =
    canStartPayment &&
    Number.isFinite(invoiceAmount) &&
    invoiceAmount > 0;

  // ================================
  // PAYMENT UI
  // ================================

  return (
    <section className="lw-payment mt-5 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">

      {/* PAYMENT HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
            <Wallet size={20} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Payment
            </h3>

            <p className="text-xs text-slate-500">
              {bookingReference(bookingId)} · Test mode
            </p>
          </div>

        </div>

        {loaded && (
          <Status status={p?.status ?? "UNPAID"} />
        )}

      </div>

      {/* PAYMENT AMOUNT */}

      <div className="flex flex-wrap items-end justify-between gap-3 border-y border-slate-200 py-4">

        <div>

          <p className="text-xs text-slate-500">
            {p?.status === "PAID"
              ? "Recorded amount"
              : "Bill total"}
          </p>

          <p className="text-2xl font-bold text-slate-900">
            {p || total !== undefined
              ? money(p?.amount ?? total ?? 0)
              : "—"}
          </p>

        </div>

        {p && (
          <div className="text-right text-sm text-slate-600">

            {method(p)}

            <p className="text-xs">
              {new Date(p.updatedAt).toLocaleString()}
            </p>

          </div>
        )}

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* LOADING STATE */}

      {busy && (
        <p
          role="status"
          className="text-sm text-slate-500"
        >
          Updating payment…
        </p>
      )}

      {!busy && !loaded && (
        <button
          type="button"
          className={secondary}
          onClick={() => setRevision((v) => v + 1)}
        >
          Retry loading
        </button>
      )}

      {/* RAZORPAY AVAILABILITY */}

      {showRazorpay && (
        <RazorpayCheckout
          key={bookingId}
          bookingId={bookingId}
          amount={invoiceAmount}
        />
      )}

      {/* EXISTING PAYMENT ACTIONS */}

      {loaded && (
        <>

          <div className="flex flex-wrap gap-2">

            {/* CUSTOMER PAYMENT OPTIONS */}

            {!worker &&
              (!p ||
                ["FAILED", "CANCELLED"].includes(
                  p.status
                )) && (
                <>

                  <button
                    type="button"
                    className={primary}
                    disabled={busy}
                    onClick={() => void act("START_DEMO")}
                  >
                    <CreditCard
                      size={16}
                      className="mr-2 inline"
                    />
                    Demo UPI
                  </button>

                  <button
                    type="button"
                    className={secondary}
                    disabled={busy}
                    onClick={() => void act("START_CASH")}
                  >
                    <Banknote
                      size={16}
                      className="mr-2 inline"
                    />
                    Test cash
                  </button>

                </>
              )}

            {/* PENDING PAYMENT ACTIONS */}

            {p?.status === "PENDING" && (
              <>

                {!worker &&
                  p.method === "DEMO_UPI" && (
                    <>
                      {button(
                        "Simulate success",
                        "DEMO_SUCCESS"
                      )}

                      {button(
                        "Simulate failure",
                        "DEMO_FAIL",
                        false
                      )}
                    </>
                  )}

                {!worker &&
                  button(
                    "Cancel payment",
                    "CANCEL",
                    false
                  )}

                {worker &&
                  p.method === "CASH" &&
                  button(
                    "Confirm test cash receipt",
                    "CONFIRM_CASH"
                  )}

              </>
            )}

            {/* PDF INVOICE */}

            {(p || total !== undefined) && (
              <button
                type="button"
                className={secondary}
                onClick={() =>
                  downloadInvoice({
                    bookingId,
                    amount: p?.amount ?? total ?? 0,
                  })
                }
              >
                <Receipt
                  size={16}
                  className="mr-2 inline"
                />

                Download test invoice
              </button>
            )}

            {/* PDF RECEIPT */}

            {p?.status === "PAID" && (
              <button
                type="button"
                className={secondary}
                onClick={() => receipt(p)}
              >
                <Receipt
                  size={16}
                  className="mr-2 inline"
                />

                Download receipt
              </button>
            )}

            {/* REFRESH */}

            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => setRevision((v) => v + 1)}
              aria-label="Refresh payment"
            >
              <RefreshCw size={16} />
            </button>

          </div>

          {/* WORKER WAITING MESSAGE */}

          {worker &&
            (!p ||
              ["FAILED", "CANCELLED"].includes(
                p.status
              )) && (
              <p className="text-sm text-slate-500">
                Waiting for customer to select a
                payment method.
              </p>
            )}

        </>
      )}

      {/* TEST ENVIRONMENT NOTICE */}

      <p className="text-xs text-slate-500">
        Test transactions only. No online funds are
        transferred.
      </p>

    </section>
  );
}

// ================================
// PAYMENT HISTORY
// ================================

export function PaymentHistory({ worker = false }: { worker?: boolean } = {}) {
  const [rows, setRows] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState("");

  // ================================
  // FETCH PAYMENT HISTORY
  // ================================

  const load = useCallback(async () => {
    setBusy(true);
    setError("");

    try {
      const r = await api.get<Payment[]>("/payments");

      setRows(r.data);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(initial);
  }, [load]);

  // ================================
  // MONTHLY FILTER
  // ================================

  const monthly = rows.filter(
    (p) =>
      !month ||
      p.updatedAt.slice(0, 7) === month
  );

  // ================================
  // SEARCH AND STATUS FILTER
  // ================================

  const visible = monthly
    .filter(
      (p) =>
        (filter === "ALL" || p.status === filter) &&
        `${bookingReference(p.bookingId)} ${p.bookingId} ${p.reference} ${method(p)}`
          .toLowerCase()
          .includes(query.toLowerCase())
    )
    .sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );

  // ================================
  // PAGINATION
  // ================================

  const pagination = useWorkspacePagination(
    visible,
    JSON.stringify([filter, query, month])
  );

  // ================================
  // PAYMENT STATISTICS
  // ================================

  const demoTotal = monthly
    .filter(
      (p) =>
        p.status === "PAID" &&
        p.method === "DEMO_UPI"
    )
    .reduce(
      (sum, p) => sum + Number(p.amount),
      0
    );

  const cashTotal = monthly
    .filter(
      (p) =>
        p.status === "PAID" &&
        p.method === "CASH"
    )
    .reduce(
      (sum, p) => sum + Number(p.amount),
      0
    );

  const pendingCount = monthly.filter(
    (p) => p.status === "PENDING"
  ).length;

  const statistics = [
    {
      label: "Demo paid total (test)",
      value: money(demoTotal),
    },
    {
      label: "Test cash total",
      value: money(cashTotal),
    },
    {
      label: "Pending records",
      value: pendingCount,
    },
  ];

  // ================================
  // PAYMENT HISTORY UI
  // ================================

  return (
    <section className="lw-workspace space-y-5">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-2xl font-bold text-slate-900">
            {worker ? "Earnings overview (test)" : "Payments"}
          </h2>

          <p className="text-sm text-slate-500">
            Test transaction records and receipts
          </p>

        </div>

        <button
          type="button"
          className={secondary}
          disabled={busy}
          onClick={() => void load()}
        >
          Refresh
        </button>

      </div>

      {/* SUMMARY CARDS */}

      <div className="grid gap-3 sm:grid-cols-3">

        {statistics.map(({ label, value }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >

            <p className="text-sm text-slate-500">
              {label}
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {value}
            </p>

          </div>
        ))}

      </div>

      {/* PAYMENT WORKSPACE */}

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">

        {/* FILTERS */}

        <div className="flex flex-wrap gap-3">

          <input
            type="month"
            aria-label="Filter by month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2"
          />

          <button
            type="button"
            className={secondary}
            onClick={() => setMonth("")}
          >
            All months
          </button>

          <input
            aria-label="Search payments"
            placeholder="Booking ID or reference"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2"
          />

          <select
            aria-label="Payment status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2"
          >
            {[
              "ALL",
              "PAID",
              "PENDING",
              "FAILED",
              "CANCELLED",
            ].map((status) => (
              <option key={status}>
                {status}
              </option>
            ))}
          </select>

        </div>

        {/* PAYMENT TABLE */}

        {error ? (
          <p
            role="alert"
            className="text-red-600"
          >
            {error}
          </p>
        ) : busy ? (
          <p>Loading payments…</p>
        ) : visible.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No matching payment records.
          </p>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="text-slate-500">

                <tr>

                  {[
                    "Booking",
                    "Method",
                    "Amount",
                    "Status",
                    "Updated",
                    "Receipt",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="p-3 font-medium"
                    >
                      {heading}
                    </th>
                  ))}

                </tr>

              </thead>

              <tbody>

                {pagination.items.map((p) => (
                  <tr
                    key={p.bookingId}
                    className="border-t border-slate-200"
                  >

                    <td className="p-3 font-semibold">
                      {bookingReference(p.bookingId)}
                    </td>

                    <td className="p-3">
                      {method(p)}
                    </td>

                    <td className="whitespace-nowrap p-3">
                      {money(p.amount)}
                    </td>

                    <td className="p-3">
                      <Status status={p.status} />
                    </td>

                    <td className="whitespace-nowrap p-3">
                      {new Date(
                        p.updatedAt
                      ).toLocaleString()}
                    </td>

                    <td className="p-3">

                      {p.status === "PAID" && (
                        <button
                          type="button"
                          className="font-semibold text-blue-700"
                          onClick={() => receipt(p)}
                        >
                          Download
                        </button>
                      )}

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        {/* PAGINATION CONTROLS */}

        <WorkspacePagination {...pagination} />

      </div>

    </section>
  );
}