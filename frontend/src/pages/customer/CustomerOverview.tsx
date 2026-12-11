import { Link } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Search,
  Star,
} from "lucide-react";

type CustomerOverviewProps = {
  totalBookings: number;
  pendingBookings: number;
  completedBookings: number;
  reviewsGiven: number;
  loading: boolean;
  onFindWorkers: () => void;
};

const shortcuts = [
  { label: "Find professionals", description: "Browse trusted local workers", path: "find-workers", icon: Search },
  { label: "My orders", description: "Track your service requests", path: "bookings", icon: CalendarDays },
  { label: "My bills", description: "Review invoices and payments", path: "bills", icon: FileText },
  { label: "My reviews", description: "Manage your feedback", path: "reviews", icon: Star },
];

export default function CustomerOverview({
  totalBookings,
  pendingBookings,
  completedBookings,
  reviewsGiven,
  loading,
  onFindWorkers,
}: CustomerOverviewProps) {
  const stats = [
    {
      title: "Total bookings",
      value: totalBookings,
      subtitle: "All service requests",
      icon: CalendarDays,
      tone: "blue",
    },
    {
      title: "Pending requests",
      value: pendingBookings,
      subtitle: "Awaiting confirmation",
      icon: Clock3,
      tone: "amber",
    },
    {
      title: "Completed",
      value: completedBookings,
      subtitle: "Successfully finished",
      icon: CheckCircle2,
      tone: "green",
    },
    {
      title: "Reviews given",
      value: reviewsGiven,
      subtitle: "Feedback you shared",
      icon: Star,
      tone: "violet",
    },
  ];

  const completion = totalBookings
    ? Math.round((completedBookings / totalBookings) * 100)
    : 0;

  return (
    <div className="lw-customer-overview">
      <section className="lw-customer-welcome" aria-labelledby="customer-welcome-title">
        <div className="lw-customer-welcome-copy">
          <span className="lw-customer-eyebrow">CUSTOMER WORKSPACE</span>
          <h2 id="customer-welcome-title">How can we help today?</h2>
          <p>Find the right local professional and keep every service request organised in one place.</p>
          <button type="button" className="lw-customer-primary-action" onClick={onFindWorkers}>
            Find a professional <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="lw-customer-welcome-art" aria-hidden="true">
          <BriefcaseBusiness size={76} strokeWidth={1.15} />
        </div>
      </section>

      <section className="lw-customer-stats-section" aria-labelledby="customer-activity-title">
        <div className="lw-customer-section-heading">
          <div>
            <h2 id="customer-activity-title">Your activity</h2>
            <p>A quick snapshot of your LocalWorker account.</p>
          </div>
        </div>
        <div className="lw-customer-stat-grid">
          {stats.map(({ title, value, subtitle, icon: Icon, tone }) => (
            <article className="lw-customer-stat-card" key={title}>
              <div className={`lw-customer-stat-icon tone-${tone}`}>
                <Icon size={19} aria-hidden="true" />
              </div>
              <p className="lw-customer-stat-label">{title}</p>
              <strong className="lw-customer-stat-value" aria-live="polite">
                {loading ? "—" : value.toLocaleString()}
              </strong>
              <span className="lw-customer-stat-subtitle">{subtitle}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="lw-customer-overview-bottom">
        <article className="lw-customer-progress-card">
          <div className="lw-customer-section-heading">
            <div>
              <h2>Booking completion</h2>
              <p>Progress across your service requests.</p>
            </div>
            <span className="lw-customer-progress-icon"><CheckCircle2 size={19} /></span>
          </div>
          <div className="lw-customer-completion-value">
            {loading ? "—" : `${completion}%`}
          </div>
          <div
            className="lw-customer-progress-track"
            role="progressbar"
            aria-label="Booking completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={loading ? undefined : completion}
          >
            <span style={{ width: `${loading ? 0 : completion}%` }} />
          </div>
          <p className="lw-customer-progress-caption">
            {loading ? "Loading booking activity…" : `${completedBookings} of ${totalBookings} bookings completed`}
          </p>
        </article>

        <article className="lw-customer-shortcuts-card">
          <div className="lw-customer-section-heading">
            <div>
              <h2>Quick access</h2>
              <p>Go directly to a workspace section.</p>
            </div>
          </div>
          <div className="lw-customer-shortcuts">
            {shortcuts.map(({ label, description, path, icon: Icon }) => (
              <Link className="lw-customer-shortcut" key={path} to={`/customer/dashboard/${path}`}>
                <span className="lw-customer-shortcut-icon"><Icon size={18} aria-hidden="true" /></span>
                <span className="lw-customer-shortcut-copy">
                  <strong>{label}</strong>
                  <small>{description}</small>
                </span>
                <ArrowRight className="lw-customer-shortcut-arrow" size={17} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
