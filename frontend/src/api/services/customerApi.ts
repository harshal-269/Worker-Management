import api from "../axios";
import type { Booking, Worker, ServiceOption, CustomerProfile } from "../../types/customer";
import type { Review } from "../../types/shared";

export const customerApi = {
  getBooking: (id: number) => api.get<Booking>(`/bookings/${id}`),
  getProfile: () => api.get<CustomerProfile>("/users/me"),
  updateProfile: (payload: { name: string; phone: string }) => api.put<CustomerProfile>("/users/me", payload),
  getBookings: () => api.get<Booking[]>("/bookings/my/customer"),
  getReviews: (id: number) => api.get<Review[]>(`/reviews/worker/${id}`),
  submitReview: (payload: { bookingId: number; rating: number; comment: string }) => api.post<Review>("/reviews", payload),
  getWorkers: () => api.get<Worker[]>("/workers"),
  getServices: () => api.get<ServiceOption[]>("/services"),
  getRating: (id: number) => api.get<{ averageRating: number }>(`/reviews/worker/${id}/rating`),
  getReviewCount: (id: number) => api.get<{ reviewCount: number }>(`/reviews/worker/${id}/count`),
  rescheduleBooking: (id: number, scheduledAt: string) => api.put<Booking>(`/bookings/${id}/reschedule`, { scheduledAt }),
  cancelBooking: (id: number, payload: { reason: string }) => api.put<Booking>(`/bookings/${id}/cancel`, payload),
  getWorker: (id: number) => api.get<Worker>(`/workers/${id}`),
  createBooking: (payload: { workerId: number; serviceId: number; scheduledAt: string; address: string; problemDescription: string }) => api.post<Booking>("/bookings", payload),
};
