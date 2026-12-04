
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Power,
  Star,
  Wallet,
} from "lucide-react";

import type { Booking, Worker } from "../WorkerDashboard";

type WorkerOverviewProps = {
  worker: Worker | null;
  workerName: string;
  workerLoading: boolean;
  isAvailable: boolean;
  availabilityUpdating: boolean;
  availabilityError: string;
  bookings: Booking[];
  pendingBookings: number;
  completedBookings: number;
  onToggleAvailability: () => void;
  onNavigate: (sectionId: string) => void;
  formatBookingDate: (scheduledAt: string) => string;
  formatBookingTime: (scheduledAt: string) => string;
  getCustomerLabel: (booking: Booking) => string;
  getStatusStyle: (status: Booking["status"]) => string;
  getStatusLabel: (status: Booking["status"]) => string;
};

/** Overview page for the worker workspace. Business state remains in WorkerDashboard. */
export default function WorkerOverview({
  worker,
  workerName,
  workerLoading,
  isAvailable,
  availabilityUpdating,
  availabilityError,
  bookings,
  pendingBookings,
  completedBookings,
  onToggleAvailability,
  onNavigate,
  formatBookingDate,
  formatBookingTime,
  getCustomerLabel,
  getStatusStyle,
  getStatusLabel,
}: WorkerOverviewProps) {
  const upcomingBookings = bookings
    .filter(
      (booking) =>
        booking.status === "PENDING" ||
        booking.status === "ACCEPTED" ||
        booking.status === "IN_PROGRESS",
    )
    .sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() -
        new Date(b.scheduledAt).getTime(),
    )
    .slice(0, 4);

  const stats = [
    {
      label: "Total bookings",
      value: bookings.length,
      detail: "All customer requests",
      icon: CalendarDays,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      label: "Pending requests",
      value: pendingBookings,
      detail: "Require your attention",
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-600",
    },
    {
      label: "Completed jobs",
      value: completedBookings,
      detail: "Successfully completed",
      icon: CheckCircle2,
      iconStyle: "bg-blue-50 text-emerald-600",
    },
    {
      label: "Experience",
      value: worker ? `${worker.experience} yrs` : "—",
      detail: "Professional experience",
      icon: Star,
      iconStyle: "bg-purple-50 text-purple-600",
    },
  ];

  return (
    <div className="space-y-8">
      <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="lw-panel p-6 sm:p-8"><p className="lw-muted text-sm">{new Date().toLocaleDateString("en-IN", {weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{workerLoading ? "Welcome back" : `Welcome back, ${workerName}`}</h2><p className="lw-muted mt-3 text-sm leading-6">Manage requests, keep your services up to date and grow your business.</p>{worker?.location && <p className="lw-muted mt-3 flex items-center gap-2 text-sm"><MapPin size={16}/>{worker.location}</p>}<button type="button" onClick={() => onNavigate("bookings")} className="lw-primary-button mt-6">Manage bookings <ArrowRight size={17}/></button></div>
        <div className="lw-panel p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Availability</h2><Power size={20} className="lw-accent"/></div><p className="mt-4 text-2xl font-bold">{workerLoading ? "Loading…" : isAvailable ? "Available" : "Unavailable"}</p><p className="lw-muted mt-2 text-sm leading-6">{isAvailable ? "Customers can send you booking requests." : "Your profile is unavailable for new requests."}</p><button type="button" role="switch" aria-checked={isAvailable} aria-label="Worker availability" disabled={availabilityUpdating || workerLoading || !worker} onClick={onToggleAvailability} className="lw-primary-button mt-5">{availabilityUpdating ? "Updating…" : isAvailable ? "Set as unavailable" : "Set as available"}</button>{availabilityError && <p role="alert" className="mt-3 text-sm text-red-600">{availabilityError}</p>}</div>
      </section>
      {/* Performance statistics */}
      <section>
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Performance
          </p>
          <h2 className="mt-1 text-xl font-bold text-gray-900">
            Your activity
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            A quick overview of your work on LocalWorker.
          </p>
        </div>

        <div className="lw-panel grid grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="lw-metric p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-gray-500">
                      {stat.label}
                    </p>
                    <h3 className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">
                      {stat.value}
                    </h3>
                  </div>

                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconStyle}`}
                  >
                    <Icon size={22} />
                  </div>
                </div>

                <p className="mt-4 text-xs text-gray-400">{stat.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Upcoming bookings and earnings */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-none xl:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-5 sm:p-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Latest activity
              </p>
              <h2 className="mt-1 text-lg font-bold text-gray-900">
                Upcoming bookings
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Stay on top of your customer requests.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("bookings")}
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-700 transition hover:text-blue-900"
            >
              View all
              <ArrowRight size={16} />
            </button>
          </div>

          {upcomingBookings.length === 0 ? (
            <div className="px-5 py-12 text-center sm:px-6">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50 text-gray-400">
                <CalendarDays size={26} />
              </div>
              <h3 className="mt-4 font-bold text-gray-900">
                No upcoming bookings
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                New customer requests will appear here. Keep your availability
                turned on to receive bookings.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("services")}
                className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Manage services
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {upcomingBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col justify-between gap-4 p-5 transition hover:bg-gray-50/70 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-emerald-700">
                      <UserRoundIcon />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-bold text-gray-900">
                        {getCustomerLabel(booking)}
                      </h3>
                      <p className="mt-1 text-sm text-gray-600">
                        {booking.serviceName}
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400">
                        <span>
                          {formatBookingDate(booking.scheduledAt)}
                        </span>
                        <span>·</span>
                        <span>
                          {formatBookingTime(booking.scheduledAt)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                        booking.status,
                      )}`}
                    >
                      {getStatusLabel(booking.status)}
                    </span>

                    <span className="text-xs font-medium text-gray-400">
                      #{booking.accountBookingNumber ?? booking.id}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lw-panel p-6"><Wallet size={24} className="lw-accent"/><h3 className="mt-4 text-lg font-semibold">Billing workspace</h3><p className="lw-muted mt-2 text-sm leading-6">View your bills and manage payment records. An aggregate earnings summary is not available yet.</p><button type="button" onClick={() => onNavigate("bills")} className="lw-primary-button mt-5">View bills <ArrowRight size={17}/></button></div>
      </section>

      {/* Quick actions */}
      <section>
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Shortcuts
          </p>
          <h2 className="mt-1 text-xl font-bold text-gray-900">
            Quick actions
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            {
              title: "Manage bookings",
              description: "Review and respond to requests",
              icon: CalendarDays,
              style: "bg-blue-50 text-blue-600",
              section: "bookings",
            },
            {
              title: "Manage services",
              description: "Update services and prices",
              icon: BriefcaseBusiness,
              style: "bg-purple-50 text-purple-600",
              section: "services",
            },
            {
              title: "View reviews",
              description: "See what customers say",
              icon: Star,
              style: "bg-amber-50 text-amber-600",
              section: "reviews",
            },
          ].map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.section}
                type="button"
                onClick={() => onNavigate(action.section)}
                className="group flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-none transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-none"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${action.style}`}
                >
                  <Icon size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-gray-900">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {action.description}
                  </p>
                </div>

                <ArrowRight
                  size={18}
                  className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Professional profile summary */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-none sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-emerald-700">
            <BriefcaseBusiness size={26} />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Professional profile
            </p>
            <h2 className="mt-1 truncate text-lg font-bold text-gray-900">
              {workerLoading ? "Loading profile..." : workerName}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {worker?.experience ?? 0} years of professional experience
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("profile")}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-blue-50"
        >
          View profile
          <ArrowRight size={16} />
        </button>
      </section>

      {/* Profile reminder */}
      <section className="flex flex-col gap-4 rounded-2xl border border-emerald-100 bg-blue-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h3 className="font-bold text-emerald-950">
            Make your profile stand out
          </h3>
          <p className="mt-1 text-sm leading-6 text-emerald-800">
            Keep your professional information and service details up to date
            so customers know what you offer.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("profile")}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Update profile
          <ArrowRight size={16} />
        </button>
      </section>
    </div>
  );
}

function UserRoundIcon() {
  return <Star size={20} />;
}
