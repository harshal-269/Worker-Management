import type { BookingStatus } from "./shared";

export type Booking = {
  id: number;
  accountBookingNumber?: number | null;
  customerId: number;
  workerId: number;
  serviceId: number;
  serviceName: string;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  workerName?: string | null;
  workerEmail?: string | null;
  workerPhone?: string | null;
  workerLocation?: string | null;
  workerExperience?: number | null;
  scheduledAt: string;
  address: string;
  problemDescription: string;
  status: BookingStatus;
  cancellationReason?: string | null;
  rejectionReason?: string | null;
  cancelledAt?: string | null;
  rejectedAt?: string | null;
};

export type Worker = {
  id: number;
  name: string;
  location: string | null;
  experience: number;
  description: string | null;
  available: boolean;
  profileImage: string | null;
  services: ServiceOption[];
};

export type ServiceOption = {
  id: number;
  name: string;
  description?: string | null;
  color?: string;
  price?: number | null;
};

export type CustomerProfile = {
  profileImage?: string | null;
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
};



export type WorkerRating = {
  averageRating: number;
  reviewCount: number;
};

export type BookingForm = {
  scheduledAt: string;
  address: string;
  problemDescription: string;
  serviceId: string;
};
