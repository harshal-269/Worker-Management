import { useEffect, useState } from "react";
import { CreditCard, ShieldCheck, RefreshCw } from "lucide-react";
import api from "../api/axios";

type Props = {
  bookingId: number;
  amount: number;
};

type GatewayStatus = {
  provider: string;
  enabled: boolean;
  mode: string;
};

export default function RazorpayCheckout({
  bookingId,
  amount,
}: Props) {
  const [gateway, setGateway] =
    useState<GatewayStatus | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/gateway-orders/booking/${bookingId}/status`
        );

        if (active) {
          setGateway(response.data);
        }
      } catch {
        if (active) {
          setGateway(null);
          setError("Unable to check gateway availability.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadStatus();

    return () => {
      active = false;
    };
  }, [bookingId, revision]);

  const formattedAmount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

  return (
    <section className="rounded-xl border border-slate-200
      bg-white p-4 dark:border-slate-700 dark:bg-slate-900">

      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-blue-50 p-3
          text-blue-600 dark:bg-blue-950">
          <CreditCard size={22} />
        </div>

        <div className="flex-1">
          <h3 className="font-semibold">
            Online payment
          </h3>

          <p className="text-xs text-slate-500">
            Razorpay integration
          </p>
        </div>

        <span className="text-xs font-medium
          text-slate-500">
          {gateway?.mode ?? "Unavailable"}
        </span>
      </div>

      <div className="my-4 flex items-center
        justify-between border-y border-slate-200
        py-4 dark:border-slate-700">

        <span className="text-sm text-slate-500">
          Amount payable
        </span>

        <span className="text-xl font-semibold">
          {formattedAmount}
        </span>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">
          Checking payment gateway...
        </p>
      ) : error ? (
        <div className="flex items-center justify-between">
          <p className="text-sm text-red-500">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setRevision((value) => value + 1)}
            className="rounded-lg border p-2"
            aria-label="Retry gateway status"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled
          className="w-full cursor-not-allowed rounded-lg
            bg-slate-200 px-4 py-3 text-sm font-semibold
            text-slate-500 dark:bg-slate-800"
        >
          {gateway?.enabled
            ? "Checkout not connected"
            : "Online gateway unavailable"}
        </button>
      )}

      <div className="mt-3 flex items-center gap-2
        text-xs text-slate-500">

        <ShieldCheck size={15} />

        <span>
          External payment processing is not active.
        </span>
      </div>
    </section>
  );
}