import type { BookingStatus } from "./shared";

export interface Worker {
  id: number;
  name: string;
  location: string;
  experience: number;
  description: string;
  available: boolean;
  profileImage: string | null;
}

export interface ServiceItem {
  id: number;
  name: string;
  description: string;
  price: number | null;
  active: boolean;
}

export interface WorkerServiceOffering {
  id: number;
  serviceId: number;
  serviceName: string;
  serviceDescription: string | null;
  price: number | null;
  active: boolean;
}

export interface Booking {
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
  rejectionReason?: string | null;
  rejectedAt?: string | null;
}
