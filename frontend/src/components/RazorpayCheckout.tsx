
import { useState } from "react";
import { CreditCard, ShieldCheck, CheckCircle2 } from "lucide-react";
import api from "../api/axios";

type Props = {
  bookingId: number;
  amount: number;
};

type GatewayOrder = {
  bookingId: number;
  keyId: string;
  orderId: string;
  reference: string;
  amount: number;
  currency: string;
  provider: string;
  mode: string;
};

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  modal: {
    ondismiss: () => void;
  };
  theme: {
    color: string;
  };
};

type RazorpayInstance = {
  open: () => void;
  on: (
    event: string,
    callback: (response: {
      error?: {
        description?: string;
      };
    }) => void
  ) => void;
};

declare global {
  interface Window {
    Razorpay?: new (
      options: RazorpayOptions
    ) => RazorpayInstance;
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) {
    return true;
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

export default function RazorpayCheckout({
  bookingId,
  amount,
}: Props) {
  const [order, setOrder] = useState<GatewayOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const format = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(value);

  async function verifyPayment(response: RazorpayResponse) {
    setBusy(true);
    setError("");

    try {
      const result = await api.post(
        `/gateway-orders/booking/${bookingId}/verify`,
        {
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        }
      );

      if (result.data?.verified !== true) {
        throw new Error("Payment verification was not confirmed.");
      }

      setSuccess(true);
      setOrder(null);
    } catch (err: any) {
      console.error("Payment verification error:", err);

      setError(
        err.response?.data?.message ||
        "Payment was received, but verification could not be confirmed. Please refresh your payment status before retrying."
      );
    } finally {
      setBusy(false);
    }
  }

  async function openCheckout(currentOrder: GatewayOrder) {
    if (!window.Razorpay) {
      setError("Razorpay Checkout is not loaded. Please try again.");
      return;
    }

    const options: RazorpayOptions = {
      key: currentOrder.keyId,
      amount: currentOrder.amount,
      currency: currentOrder.currency,
      name: "LocalWorker",
      description: `Payment for booking #${bookingId}`,
      order_id: currentOrder.orderId,

      handler: (response) => {
        void verifyPayment(response);
      },

      modal: {
        ondismiss: () => {
          setBusy(false);
          setError("Payment window closed. You can retry using the same order.");
        },
      },

      theme: {
        color: "#2563eb",
      },
    };

    const checkout = new window.Razorpay(options);

    checkout.on("payment.failed", (response) => {
      setBusy(false);

      setError(
        response.error?.description ||
        "Payment failed. You can try again."
      );
    });

    checkout.open();
    setBusy(false);
  }

  async function startPayment() {
    if (busy || success) return;

    setBusy(true);
    setError("");

    try {
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Unable to load Razorpay Checkout.");
      }

      // Reuse the existing order if the customer previously
      // closed Checkout or a payment attempt failed.
      if (order) {
        await openCheckout(order);
        return;
      }

      // Create a genuine Razorpay order through our backend.
      const response = await api.post<GatewayOrder>(
        `/gateway-orders/booking/${bookingId}`
      );

      const createdOrder = response.data;

      if (
        createdOrder.provider !== "RAZORPAY" ||
        createdOrder.mode !== "TEST" ||
        !createdOrder.keyId ||
        !createdOrder.orderId ||
        !createdOrder.amount
      ) {
        throw new Error("Invalid Razorpay order response.");
      }

      setOrder(createdOrder);

      await openCheckout(createdOrder);
    } catch (err: any) {
      console.error("Razorpay checkout error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to start Razorpay Checkout."
      );

      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">

      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-blue-50 p-3 text-blue-600 dark:bg-blue-950">
          <CreditCard size={22} />
        </div>

        <div className="flex-1">
          <h3 className="font-semibold">
            Online Payment
          </h3>

          <p className="text-xs text-slate-500">
            Secure Razorpay Test Mode Checkout
          </p>
        </div>
      </div>

      <div className="my-4 flex items-center justify-between border-y border-slate-200 py-4 dark:border-slate-700">
        <span className="text-sm text-slate-500">
          Amount to pay
        </span>

        <span className="text-xl font-semibold">
          {format(order ? order.amount / 100 : amount)}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-3 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      {success ? (
        <div
          className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700 dark:bg-green-950 dark:text-green-300"
          role="status"
        >
          <CheckCircle2 size={20} />
          Payment verified successfully!
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void startPayment()}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy
            ? "Processing..."
            : order
              ? "Retry Payment"
              : "Pay with Razorpay"}
        </button>
      )}

      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <ShieldCheck size={15} />

        <span>
          Test mode only. No real money will be charged.
        </span>
      </div>

    </section>
  );
}
