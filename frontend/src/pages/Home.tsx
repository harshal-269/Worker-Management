import BrandMark from "../components/BrandMark";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Search, MapPin, Wrench, Zap, Paintbrush, Hammer, Snowflake, Sparkles, Menu, X, CalendarCheck, Star, ShieldCheck, CheckCircle2, LayoutDashboard, Heart, Coffee, Code2 } from "lucide-react";
import { ThemeToggle } from "../components/theme/ThemeProvider";

const services = [
  { name: "Plumbing", description: "Pipes, leaks and fittings.", icon: Wrench, group: "Repairs", tone: "blue" },
  { name: "Electrical", description: "Repairs and installations.", icon: Zap, group: "Repairs", tone: "gold" },
  { name: "Painting", description: "A fresh look for your space.", icon: Paintbrush, group: "Home", tone: "purple" },
  { name: "Carpentry", description: "Furniture and woodwork.", icon: Hammer, group: "Home", tone: "wood" },
  { name: "AC Repair", description: "Cooling and maintenance.", icon: Snowflake, group: "Maintenance", tone: "ice" },
  { name: "Cleaning", description: "A cleaner, fresher home.", icon: Sparkles, group: "Maintenance", tone: "green" },
];
const filters = ["All services", "Home", "Repairs", "Maintenance"];
const steps = [
  { icon: Search, title: "Find your service", description: "Browse services or search in your neighbourhood." },
  { icon: Star, title: "Choose a professional", description: "Explore profiles and customer feedback before deciding." },
  { icon: CalendarCheck, title: "Request a booking", description: "Send a request and manage your booking in your dashboard." },
];
export default function Home() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [location, setLocation] = useState("");
  const [filter, setFilter] = useState("All services");
  const [menu, setMenu] = useState(false);
  const openWorkerSearch = (service = "") => {
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set("search", searchTerm.trim());
    if (location.trim()) params.set("location", location.trim());
    if (service.trim()) params.set("service", service.trim());
    const query = params.toString();
    if (sessionStorage.getItem("role") === "CUSTOMER") {
      navigate(`/customer/dashboard/find-workers${query ? `?${query}` : ""}`);
      return;
    }
    sessionStorage.setItem("pendingWorkerSearch", query || "browse=1");
    navigate(`/login${query ? `?${query}` : ""}`);
  };
  const handleSearch = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); openWorkerSearch(); };
  return <div className="pm-home">
    <header className="pm-header"><nav className="pm-nav pm-wrap" aria-label="Main navigation">
      <a className="pm-brand inline-flex items-center gap-2" href="/"><BrandMark size={32} /><span style={{ color: "var(--pm-ink)" }}>LocalWorker<span>.</span></span></a>
      <div className={`pm-links ${menu ? "pm-open" : ""}`}>
        <a href="#services" onClick={() => setMenu(false)}>Services</a><a href="#how-it-works" onClick={() => setMenu(false)}>How it works</a><a href="#why-us" onClick={() => setMenu(false)}>Why LocalWorker</a>
      </div>
      <div className="pm-actions"><ThemeToggle/><button className="pm-signin" onClick={() => navigate("/login")}>Sign in</button><button className="pm-pill pm-dark-button pm-join" onClick={() => navigate("/register")}>Get started <ArrowUpRight size={15}/></button><button className="pm-menu" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button></div>
    </nav></header>
    <main>
      <section className="pm-wrap pm-hero">
        <div className="pm-eyebrow">LOCAL SERVICES. SIMPLIFIED.</div>
        <div className="pm-hero-grid"><div><h1>Good work.<br/><span>Close to home.</span></h1><p>Find the right local professional, request a service and manage every booking in one place.</p><a className="pm-link" href="#services">Discover services <ArrowRight size={18}/></a></div><div className="pm-hero-visual"><div className="pm-preview-top"><span>LocalWorker.</span><span>Service workspace</span></div><div className="pm-preview-title"><LayoutDashboard size={24}/> Everything in one place</div>{[{icon:Search,title:"Discover professionals",sub:"Search by service and location"},{icon:CalendarCheck,title:"Manage your bookings",sub:"Keep track of service requests"},{icon:CheckCircle2,title:"Review completed work",sub:"Share your experience"}].map(item=><div className="pm-preview-row" key={item.title}><item.icon size={24}/><div><strong>{item.title}</strong><small>{item.sub}</small></div><ArrowUpRight size={17}/></div>)}</div></div>
        <form className="pm-search" onSubmit={handleSearch}><label><Search size={22}/><input aria-label="Service" placeholder="What service do you need?" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/></label><label><MapPin size={22}/><input aria-label="Location" placeholder="Your city or area" value={location} onChange={e => setLocation(e.target.value)}/></label><button className="pm-pill pm-blue" type="submit">Find professionals <ArrowRight size={18}/></button></form>
        <div className="pm-category-rail" aria-label="Service categories">{services.map(s => <button key={s.name} onClick={() => openWorkerSearch(s.name)}><span className={`pm-mini pm-${s.tone}`}><s.icon size={34} strokeWidth={1.6}/></span>{s.name}</button>)}</div>
      </section>
      <section id="services" className="pm-section pm-alt"><div className="pm-wrap"><div className="pm-section-heading"><h2>What needs doing?</h2><p>Everyday essentials. Expert solutions.</p></div><div className="pm-filters" aria-label="Filter services">{filters.map(f => <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}</div><div className="pm-catalog">{services.filter(s => filter === "All services" || s.group === filter).map(s => <article key={s.name} className="pm-service"><div className={`pm-art pm-${s.tone}`}><s.icon size={112} strokeWidth={1.25}/></div><h3>{s.name}</h3><p>{s.description}</p><button className="pm-link" onClick={() => openWorkerSearch(s.name)}>Find professionals <ArrowRight size={17}/></button></article>)}</div></div></section>
      <section id="how-it-works" className="pm-wrap pm-section"><div className="pm-section-heading"><h2>Three simple steps.</h2><p>From finding help to getting things done.</p></div><div className="pm-steps">{steps.map((s,i) => <article key={s.title}><div className="pm-step-top"><s.icon size={30}/><span>0{i+1}</span></div><h3>{s.title}</h3><p>{s.description}</p></article>)}</div></section>
      <section id="why-us" className="pm-section pm-alt"><div className="pm-wrap pm-feature"><div><ShieldCheck size={38}/><h2>Make the right choice.</h2><p>Explore local profiles, customer reviews and booking tools in one place.</p><button className="pm-pill pm-blue" onClick={() => openWorkerSearch()}>Find your professional <ArrowRight size={18}/></button></div><div className="pm-feature-worker"><div className="pm-eyebrow">FOR PROFESSIONALS</div><h2>Your skills.<br/>More opportunities.</h2><p>Create your account, list your services and manage requests.</p><button className="pm-pill pm-dark-button" onClick={() => navigate("/register")}>Join LocalWorker <ArrowUpRight size={17}/></button></div></div></section>
    </main>
    <footer className="pm-wrap py-7 text-xs" style={{ color: "var(--pm-muted)" }}>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:justify-between">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          <a href="/" aria-label="LocalWorker home"><BrandMark size={25} /></a>
          <span>© {new Date().getFullYear()} LocalWorker</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>Local services, made simpler.</span>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <a className="hover:underline underline-offset-4" href="#services">Services</a>
          <a className="hover:underline underline-offset-4" href="#how-it-works">How it works</a>
          <button type="button" className="hover:underline underline-offset-4" onClick={() => navigate("/login")}>Sign in</button>
        </nav>
      </div>
      <div className="mt-5 flex items-center justify-center border-t border-current/15 pt-4">
        <span>Made with ❤️, chai ☕ &amp; code.</span>
      </div>
    </footer>
  </div>;
}
