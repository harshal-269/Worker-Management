import api from "../axios";
import type { Booking, Worker, ServiceItem, WorkerServiceOffering } from "../../types/worker";
import type { Review } from "../../types/shared";

export const workerApi = {
  getReviews: (id: number) => api.get<Review[]>(`/reviews/worker/${id}`),
  getRating: (id: number) => api.get<{ averageRating: number }>(`/reviews/worker/${id}/rating`),
  getReviewCount: (id: number) => api.get<{ reviewCount: number }>(`/reviews/worker/${id}/count`),
  getBooking: (id: number) => api.get<Booking>(`/bookings/${id}`),
  getProfile: () => api.get<Worker>("/workers/me"),
  updateProfile: (payload: { name: string; location: string; experience: number; description: string }) => api.put<Worker>("/workers/me/profile", payload),
  uploadImage: (id: number, payload: FormData) => api.post<{
        message: string;
        workerId: number;
        filename: string;
        imageUrl: string;
      }>(`/images/upload/worker/${id}`, payload),
  getImage: (filename: string, payload: { responseType: "blob" }) => api.get<Blob>(`/images/${filename}`, payload),
  getBookings: () => api.get<Booking[]>("/bookings/my"),
  getOfferings: () => api.get<WorkerServiceOffering[]>("/workers/me/offerings"),
  getServices: () => api.get<ServiceItem[]>("/services"),
  addOffering: (payload: { serviceId: number; price: number }) => api.post<WorkerServiceOffering>("/workers/me/offerings", payload),
  updateOffering: (id: number, payload: { serviceId: number; price: number }) => api.put<WorkerServiceOffering>(`/workers/me/offerings/${id}`, payload),
  deleteOffering: (id: number) => api.delete(`/workers/me/offerings/${id}`),
  updateBookingStatus: (id: number, action: string) => api.put<Booking>(`/bookings/${id}/${action}`),
  rejectBooking: (id: number, payload: { reason: string }) => api.put<Booking>(`/bookings/${id}/reject`, payload),
  updateAvailability: (payload: { available: boolean }) => api.patch<Worker>("/workers/me/availability", payload),
  getImageByPath: (path: string, config: { responseType: "blob" }) => api.get<Blob>(path, config),
};
