import {
  Settings,
  ShieldCheck,
  UserRound,
  Bell,
  LockKeyhole,
  Palette,
  Sparkles,
  Clock3,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./CustomerSettings.css";

export default function CustomerSettings() {
  const navigate = useNavigate();

  const settingsSections = [
    {
      icon: UserRound,
      title: "Account preferences",
      description:
        "Manage your personal information, contact details and profile photo.",
      status: "Available",
      available: true,
      action: "Manage through My Profile",
      onSelect: () => navigate("/customer/dashboard/profile"),
    },
    {
      icon: Bell,
      title: "Notifications",
      description:
        "Notification preferences and communication controls for your account.",
      status: "Coming soon",
      available: false,
    },
    {
      icon: LockKeyhole,
      title: "Security & privacy",
      description:
        "Additional account security, session and privacy controls.",
      status: "Coming soon",
      available: false,
    },
    {
      icon: Palette,
      title: "Appearance",
      description:
        "Personalize the look and feel of your workspace.",
      status: "Coming soon",
      available: false,
    },
  ];

  return (
    <div className="lw-customer-settings">
      <section className="lw-settings-hero">
        <div className="lw-settings-hero-copy">
          <span className="lw-settings-kicker">
            <Settings size={14} />
            Customer workspace
          </span>
          <h2>Settings</h2>
          <p>
            Manage your account and workspace preferences from one place.
            More controls will become available as LocalWorker grows.
          </p>
        </div>
        <div className="lw-settings-hero-art" aria-hidden="true">
          <Settings size={54} strokeWidth={1.35} />
          <span />
        </div>
      </section>

      <section className="lw-settings-intro">
        <div className="lw-settings-intro-icon">
          <Settings size={20} />
        </div>
        <div>
          <h3>Workspace preferences</h3>
          <p>Quick access to the settings currently available to you.</p>
        </div>
        <span className="lw-settings-intro-count">1 available</span>
      </section>

      <section className="lw-settings-grid" aria-label="Settings options">
        {settingsSections.map((item, index) => {
          const Icon = item.icon;
          return (
            <article
              key={item.title}
              className={`lw-settings-card${item.available ? " is-available" : ""}`}
            >
              <div className="lw-settings-card-top">
                <div className="lw-settings-card-icon">
                  <Icon size={21} strokeWidth={1.8} />
                </div>
                <span
                  className={`lw-settings-status${item.available ? " available" : ""}`}
                >
                  {item.status}
                </span>
              </div>

              <div className="lw-settings-card-content">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>

              {item.available ? (
                <button
                  type="button"
                  className="lw-settings-action"
                  onClick={item.onSelect}
                >
                  <ShieldCheck size={16} />
                  {item.action}
                  <ArrowRight size={15} className="lw-settings-action-arrow" />
                </button>
              ) : (
                <div className="lw-settings-future">
                  <Clock3 size={15} />
                  Planned for a future update
                </div>
              )}
              <span className="lw-settings-card-index">
                {String(index + 1).padStart(2, "0")}
              </span>
            </article>
          );
        })}
      </section>

      <section className="lw-settings-coming">
        <div className="lw-settings-coming-icon">
          <Sparkles size={22} />
        </div>
        <div>
          <h3>More control, coming soon</h3>
          <p>
            We're planning more ways to personalize your LocalWorker
            experience. New settings will be introduced as their features
            become available.
          </p>
        </div>
      </section>
    </div>
  );
}
