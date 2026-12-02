import { Link } from "react-router-dom";

import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock,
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
      title: "Total Bookings",
      value: totalBookings,
      subtitle: "Your service requests",
      icon: CalendarDays,
      iconStyle: "bg-blue-50 text-blue-600",
      accent: "border-blue-100",
    },
    {
      title: "Pending Requests",
      value: pendingBookings,
      subtitle: "Awaiting confirmation",
      icon: Clock,
      iconStyle: "bg-amber-50 text-amber-600",
      accent: "border-amber-100",
    },
    {
      title: "Completed",
      value: completedBookings,
      subtitle: "Successfully completed",
      icon: CheckCircle2,
      iconStyle: "bg-blue-50 text-emerald-600",
      accent: "border-emerald-100",
    },
    {
      title: "Reviews Given",
      value: reviewsGiven,
      subtitle: "Your valuable feedback",
      icon: Star,
      iconStyle: "bg-purple-50 text-purple-600",
      accent: "border-purple-100",
    },
  ];

  const completion = totalBookings ? Math.round(completedBookings / totalBookings * 100) : 0;
  return <div className="studio-overview">
    <section className="studio-feature"><div><p className="studio-kicker">SERVICE DISCOVERY</p><h2>What can we help you with?</h2><p>Find a local professional for your next job.</p><button type="button" className="lw-primary-button" onClick={onFindWorkers}>Browse professionals <ArrowRight size={18}/></button></div><div className="studio-feature-art" aria-hidden="true"><BriefcaseBusiness size={76} strokeWidth={1}/></div></section>
    <section><h2 className="studio-section-title">Your activity</h2><div className="studio-metrics">{stats.map(card => <article key={card.title}><div className="flex items-center justify-between gap-2"><span>{card.title}</span><card.icon size={18}/></div><strong>{loading ? "—" : card.value}</strong><small>{card.subtitle}</small></article>)}</div></section>
    <section className="studio-two"><article className="studio-panel"><h2>Booking completion</h2><p className="lw-muted text-sm">Completed requests</p><strong className="studio-big">{loading ? "—" : `${completion}%`}</strong><div className="lw-progress" role="progressbar" aria-label="Booking completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={loading ? undefined : completion}><span style={{width:`${loading ? 0 : completion}%`}}/></div><p className="lw-muted mt-3 text-sm">{loading ? "Loading…" : `${completedBookings} of ${totalBookings} completed`}</p></article><article className="studio-panel"><h2>Manage your account</h2>{[["My bookings","bookings"],["My bills","bills"],["My reviews","reviews"]].map(([label,path])=><Link key={path} className="studio-row-link" to={`/customer/dashboard/${path}`}>{label}<ArrowRight size={16}/></Link>)}</article></section>
  </div>;
}
