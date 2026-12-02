export type BookingStatus =
  | "PENDING"
  | "ACCEPTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type Review = {
  id: number;
  bookingId: number;
  customerId: number;
  workerId: number;
  workerName: string;
  rating: number;
  comment: string;
  createdAt: string;
};
