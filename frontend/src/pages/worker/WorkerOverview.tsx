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
  UserRound,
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

/** Worker overview presentation. Booking and availability state remain in WorkerDashboard. */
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
      tone: "blue",
    },
    {
      label: "Pending requests",
      value: pendingBookings,
      detail: "Require your attention",
      icon: Clock3,
      tone: "amber",
    },
    {
      label: "Completed jobs",
      value: completedBookings,
      detail: "Successfully completed",
      icon: CheckCircle2,
      tone: "green",
    },
    {
      label: "Experience",
      value: worker ? `${worker.experience} yrs` : "—",
      detail: "Professional experience",
      icon: Star,
      tone: "violet",
    },
  ];

  return (
    <div className="lw-worker-overview">
      <section className="lw-worker-overview-top">
        <article className="lw-worker-welcome">
          <span className="lw-worker-eyebrow">WORKER WORKSPACE</span>
          <p className="lw-worker-date">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <h2>{workerLoading ? "Welcome back" : `Welcome back, ${workerName}`}</h2>
          <p className="lw-worker-welcome-description">
            Manage customer requests, keep your services up to date and grow your business.
          </p>
          {worker?.location && (
            <p className="lw-worker-location">
              <MapPin size={15} aria-hidden="true" />
              <span>{worker.location}</span>
            </p>
          )}
          <button
            type="button"
            onClick={() => onNavigate("bookings")}
            className="lw-worker-primary-action"
          >
            Manage bookings <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className={`lw-worker-availability ${isAvailable ? "is-available" : "is-unavailable"}`}>
          <div className="lw-worker-availability-heading">
            <span className="lw-worker-availability-icon">
              <Power size={19} aria-hidden="true" />
            </span>
            <span className="lw-worker-availability-label">Booking availability</span>
          </div>
          <div className="lw-worker-availability-status">
            <span className="lw-worker-status-dot" />
            {workerLoading ? "Loading…" : isAvailable ? "Available" : "Unavailable"}
          </div>
          <p>
            {isAvailable
              ? "Customers can discover your profile and send booking requests."
              : "Your profile is currently unavailable for new booking requests."}
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={isAvailable}
            aria-label="Worker availability"
            disabled={availabilityUpdating || workerLoading || !worker}
            onClick={onToggleAvailability}
            className="lw-worker-availability-button"
          >
            {availabilityUpdating
              ? "Updating availability…"
              : isAvailable
                ? "Set as unavailable"
                : "Set as available"}
          </button>
          {availabilityError && (
            <p role="alert" className="lw-worker-availability-error">
              {availabilityError}
            </p>
          )}
        </article>
      </section>

      <section className="lw-worker-stats-section" aria-labelledby="worker-activity-title">
        <div className="lw-worker-section-heading">
          <div>
            <h2 id="worker-activity-title">Your activity</h2>
            <p>A quick overview of your work on LocalWorker.</p>
          </div>
        </div>
        <div className="lw-worker-stat-grid">
          {stats.map(({ label, value, detail, icon: Icon, tone }) => (
            <article className="lw-worker-stat-card" key={label}>
              <span className={`lw-worker-stat-icon tone-${tone}`}>
                <Icon size={19} aria-hidden="true" />
              </span>
              <span className="lw-worker-stat-label">{label}</span>
              <strong className="lw-worker-stat-value">
                {workerLoading ? "—" : typeof value === "number" ? value.toLocaleString() : value}
              </strong>
              <small className="lw-worker-stat-detail">{detail}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="lw-worker-bookings-layout">
        <article className="lw-worker-upcoming-card">
          <header className="lw-worker-card-heading">
            <div>
              <span className="lw-worker-eyebrow">LATEST ACTIVITY</span>
              <h2>Upcoming bookings</h2>
              <p>Stay on top of your customer requests.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("bookings")}
              className="lw-worker-text-action"
            >
              View all <ArrowRight size={16} aria-hidden="true" />
            </button>
          </header>

          {upcomingBookings.length === 0 ? (
            <div className="lw-worker-empty-bookings">
              <span className="lw-worker-empty-icon">
                <CalendarDays size={25} aria-hidden="true" />
              </span>
              <h3>No upcoming bookings</h3>
              <p>
                New customer requests will appear here. Keep your availability on to receive bookings.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("services")}
                className="lw-worker-secondary-action"
              >
                Manage services <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="lw-worker-booking-list">
              {upcomingBookings.map((booking) => (
                <div className="lw-worker-booking-row" key={booking.id}>
                  <span className="lw-worker-booking-avatar">
                    <UserRound size={19} aria-hidden="true" />
                  </span>
                  <div className="lw-worker-booking-main">
                    <strong>{getCustomerLabel(booking)}</strong>
                    <span>{booking.serviceName}</span>
                    <small>
                      {formatBookingDate(booking.scheduledAt)}
                      <span aria-hidden="true"> · </span>
                      {formatBookingTime(booking.scheduledAt)}
                    </small>
                  </div>
                  <div className="lw-worker-booking-meta">
                    <span className={`lw-worker-booking-status ${getStatusStyle(booking.status)}`}>
                      {getStatusLabel(booking.status)}
                    </span>
                    <small>#{booking.accountBookingNumber ?? booking.id}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="lw-worker-billing-card">
          <span className="lw-worker-billing-icon">
            <Wallet size={23} aria-hidden="true" />
          </span>
          <span className="lw-worker-eyebrow">BILLING</span>
          <h2>Billing workspace</h2>
          <p>
            View your bills and manage payment records. An aggregate earnings summary is not available yet.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("bills")}
            className="lw-worker-secondary-action"
          >
            View bills <ArrowRight size={16} aria-hidden="true" />
          </button>
        </article>
      </section>

      <section className="lw-worker-quick-actions" aria-labelledby="worker-shortcuts-title">
        <div className="lw-worker-section-heading">
          <div>
            <h2 id="worker-shortcuts-title">Quick actions</h2>
            <p>Common tasks for managing your services.</p>
          </div>
        </div>
        <div className="lw-worker-action-grid">
          {[
            {
              title: "Manage bookings",
              description: "Review and respond to requests",
              icon: CalendarDays,
              section: "bookings",
              tone: "blue",
            },
            {
              title: "Manage services",
              description: "Update services and prices",
              icon: BriefcaseBusiness,
              section: "services",
              tone: "violet",
            },
            {
              title: "View reviews",
              description: "See what customers say",
              icon: Star,
              section: "reviews",
              tone: "amber",
            },
          ].map(({ title, description, icon: Icon, section, tone }) => (
            <button
              type="button"
              key={section}
              onClick={() => onNavigate(section)}
              className="lw-worker-action-card"
            >
              <span className={`lw-worker-action-icon tone-${tone}`}>
                <Icon size={21} aria-hidden="true" />
              </span>
              <span className="lw-worker-action-copy">
                <strong>{title}</strong>
                <small>{description}</small>
              </span>
              <ArrowRight size={17} className="lw-worker-action-arrow" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <section className="lw-worker-profile-banner">
        <span className="lw-worker-profile-icon">
          <BriefcaseBusiness size={25} aria-hidden="true" />
        </span>
        <div className="lw-worker-profile-copy">
          <span className="lw-worker-eyebrow">PROFESSIONAL PROFILE</span>
          <h2>{workerLoading ? "Loading profile…" : workerName}</h2>
          <p>{worker?.experience ?? 0} years of professional experience</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("profile")}
          className="lw-worker-profile-action"
        >
          View profile <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
