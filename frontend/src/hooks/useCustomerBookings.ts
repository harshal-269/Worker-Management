import { useState, useRef, useEffect, useCallback } from "react";
import type { Booking } from "../types/customer";
import { customerApi } from "../api/services/customerApi";

export function useCustomerBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState("");
  const bookingsRequestInFlight = useRef(false);

  const loadBookings = useCallback(async (silent = false) => {
    if (bookingsRequestInFlight.current) return;

    bookingsRequestInFlight.current = true;

    if (!silent) {
      setBookingsLoading(true);
    }

    setBookingsError("");

    try {
      const response = await customerApi.getBookings();
      setBookings((previous) =>
        JSON.stringify(previous) === JSON.stringify(response.data)
          ? previous
          : response.data,
      );
    } catch (error) {
      console.error("Failed to load customer bookings:", error);

      setBookingsError(
        "Could not load your bookings. Please log in again if your session has expired."
      );
    } finally {
      bookingsRequestInFlight.current = false;

      if (!silent) {
        setBookingsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => { void loadBookings(); }, 0);

    const refreshVisibleBookings = () => {
      if (document.visibilityState === "visible") {
        void loadBookings(true);
      }
    };
    const intervalId = window.setInterval(refreshVisibleBookings, 30000);
    document.addEventListener("visibilitychange", refreshVisibleBookings);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshVisibleBookings);
    };
  }, [loadBookings]);

  return { bookings, setBookings, bookingsLoading, bookingsError, setBookingsError, loadBookings };
}
