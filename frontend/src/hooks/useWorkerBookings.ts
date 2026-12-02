import { useState, useRef, useEffect } from "react";
import type { Booking } from "../types/worker";
import { workerApi } from "../api/services/workerApi";

export function useWorkerBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState("");
  const bookingRevision = useRef(0);

useEffect(() => {
  let isMounted = true;
  let isFetching = false;

  const loadBookings = async (showLoading = false) => {
    if (isFetching) return;

    try {
      isFetching = true;

      if (showLoading && isMounted) {
        setBookingsLoading(true);
        setBookingsError("");
      }

      const revision = bookingRevision.current;
      const response = await workerApi.getBookings();

      if (isMounted) {
        if (revision === bookingRevision.current) {
          setBookings((previous) =>
            JSON.stringify(previous) === JSON.stringify(response.data)
              ? previous : response.data,
          );
        }
        setBookingsError("");
      }
    } catch (error) {
      console.error("Unable to load worker bookings:", error);

      if (isMounted && showLoading) {
        setBookingsError(
          "Unable to load bookings. Please refresh and try again.",
        );
      }
    } finally {
      isFetching = false;

      if (isMounted && showLoading) {
        setBookingsLoading(false);
      }
    }
  };

  // Load bookings immediately when the dashboard opens.
  void loadBookings(true);

  // Poll only while the dashboard tab is visible.
  const intervalId = window.setInterval(() => {
    if (document.visibilityState === "visible") {
      void loadBookings();
    }
  }, 30000);

  // Refresh immediately when the worker returns to this tab.
  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      void loadBookings();
    }
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    isMounted = false;
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}, []);



  return { bookings, setBookings, bookingsLoading, bookingsError, setBookingsError, bookingRevision };
}
