import {  WorkspacePagination } from "../components/WorkspacePagination";
import { useWorkspacePagination } from "../hooks/useWorkspacePagination";
import { PaymentHistory } from "../components/PaymentPanel";
import AdminServices from "./AdminServices";
import api from "../api/axios";
import BrandMark from "../components/BrandMark";
import { ThemeToggle } from "../components/theme/ThemeProvider";

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  Wrench,
  Users,
  BriefcaseBusiness,
  ClipboardList,
  Search,
  Menu,
  X,
  LogOut,
  TrendingUp,
  IndianRupee,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";

type WorkerStatus = "Available" | "Unavailable";

interface Worker {
  id: number;
  name: string;
  email: string;
  service: string;
  location: string;
  rating: number | null;
  status: WorkerStatus;
  approvalStatus: "PENDING" | "APPROVED" | "SUSPENDED";
}

interface Booking {
  id: number;
  customer: string;
  worker: string;
  service: string;
  date: string;
  amount: number;
  status: string;
}

interface Customer { id: number; name: string; email: string; location: string; bookings: number; }
interface Overview { customers: Customer[]; workers: Worker[]; bookings: Booking[]; }

const navigation = [
  { label: "Overview", icon: LayoutDashboard, id: "overview" },
  { label: "Customers", icon: Users, id: "customers" },
  { label: "Workers", icon: BriefcaseBusiness, id: "workers" },
  { label: "Services", icon: Wrench, id: "services" },
  { label: "Bookings", icon: ClipboardList, id: "bookings" },
  { label: "Payments", icon: IndianRupee, id: "payments" },
];

function AdminDashboard() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [workerList, setWorkerList] = useState<Worker[]>([]);
  const [bookingList, setBookingList] = useState<Booking[]>([]);
  const [workerSearch, setWorkerSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");

  const navigateToSection = (section: string) => {
    setActiveSection(section);
    setSidebarOpen(false);

    window.scrollTo({ top: 0 });
  };

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const initial = window.setTimeout(() => {
    setLoading(true); setError("");
    api.get<Overview>("/admin/overview").then(({data}) => {
      if (cancelled) return;
      setCustomers(data.customers); setWorkerList(data.workers); setBookingList(data.bookings);
    }).catch(() => { if (!cancelled) setError("Unable to load admin records. Check your connection and permissions."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    }, 0);
    return () => { window.clearTimeout(initial); cancelled = true; };
  }, [reload]);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const changeApproval = async (worker: Worker, status: Worker["approvalStatus"]) => {
    if (!window.confirm(`Change ${worker.name}'s approval status to ${status}?`)) return;
    setActionBusy(true); setActionError("");
    try { await api.put(`/admin/workers/${worker.id}/approval`, {status}); setReload(v => v + 1); }
    catch { setActionError("Unable to change worker approval. Please try again."); }
    finally { setActionBusy(false); }
  };
  const cancelBooking = async (booking: Booking) => {
    const reason = window.prompt("Reason for administrative cancellation:");
    if (reason === null) return;
    if (!reason.trim() || reason.trim().length > 1000) { setActionError("Enter a reason of 1–1000 characters."); return; }
    setActionBusy(true); setActionError("");
    try { await api.put(`/bookings/${booking.id}/cancel`, {reason: reason.trim()}); setReload(v => v + 1); }
    catch { setActionError("Cancellation failed. The booking may no longer be eligible."); }
    finally { setActionBusy(false); }
  };
  const approvedWorkers = workerList.filter(w => w.status === "Available" && w.approvalStatus === "APPROVED").length;

  const completedBookings = bookingList.filter(
    (booking) => booking.status === "Completed",
  ).length;

  const totalRevenue = bookingList
    .filter((booking) => booking.status === "Completed")
    .reduce((total, booking) => total + booking.amount, 0);

  const filteredWorkers = workerList.filter((worker) => {
    const query = workerSearch.toLowerCase();

    return (
      worker.name.toLowerCase().includes(query) ||
      worker.email.toLowerCase().includes(query) ||
      worker.service.toLowerCase().includes(query) ||
      worker.location.toLowerCase().includes(query)
    );
  });

  const filteredCustomers = customers.filter((customer) => {
    const query = customerSearch.toLowerCase();

    return (
      customer.name.toLowerCase().includes(query) ||
      customer.email.toLowerCase().includes(query) ||
      customer.location.toLowerCase().includes(query)
    );
  });

  const filteredBookings = bookingList.filter((booking) => {
    const query = bookingSearch.toLowerCase();

    return (
      String(booking.id).includes(query) ||
      booking.customer.toLowerCase().includes(query) ||
      booking.worker.toLowerCase().includes(query) ||
      booking.service.toLowerCase().includes(query) ||
      booking.status.toLowerCase().includes(query)
    );
  });

  const customersPage = useWorkspacePagination(filteredCustomers, customerSearch);
  const workersPage = useWorkspacePagination(filteredWorkers, workerSearch);
  const bookingsPage = useWorkspacePagination(filteredBookings, bookingSearch);
  const statusStyle = (status: string) => {
    switch (status) {
      case "Available":
      case "Completed":
        return "bg-emerald-50 text-emerald-700";
      case "Pending":
        return "bg-amber-50 text-amber-700";
      case "Unavailable":
      case "Rejected":
      case "Cancelled":
        return "bg-red-50 text-red-700";
      case "Accepted":
      case "In progress":
        return "bg-blue-50 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="lw-studio studio-admin min-h-screen bg-gray-50 text-gray-800">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-100 bg-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-gray-100 px-6">
          <Link to="/" className="flex items-center gap-2">
            <BrandMark />

            <span className="text-xl font-bold text-gray-900">
              LocalWorker<span className="text-blue-600">.</span>
            </span>
          </Link>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 py-6">
          <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-white">
              <ShieldCheck size={23} />
            </div>

            <div>
              <p className="font-semibold text-gray-900">Administrator</p>
              <p className="text-xs text-emerald-700">Platform Management</p>
            </div>
          </div>
        </div>

        <p className="px-5 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Administration
        </p>

        <nav className="flex-1 space-y-1 px-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;

            return (
              <button
                key={item.id}
                onClick={() => navigateToSection(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white shadow-md shadow-emerald-100"
                    : "text-gray-600 hover:bg-emerald-50 hover:text-emerald-700"
                }`}
              >
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 p-4">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={19} />
            Back to Home
          </Link>
        </div>
      </aside>

      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-100 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-sm text-gray-500">Administration</p>
              <h1 className="text-lg font-bold text-gray-900 sm:text-xl">
                Admin Dashboard
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4"><ThemeToggle/>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
              AD
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6 lg:p-10"><div className="flex flex-wrap items-center justify-between gap-3"><p role="status">{loading ? "Loading records…" : error || "Live database records"}</p><button className="rounded-lg border px-4 py-2" disabled={loading} onClick={() => setReload(v => v + 1)}>Refresh</button></div>
          {actionError && <p role="alert" className="text-sm text-red-600">{actionError}</p>}
          <div hidden={loading || Boolean(error)}>
          <section id="overview" hidden={activeSection !== "overview"} className="scroll-mt-28">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                PLATFORM OVERVIEW
              </p>

              <h2 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
                Platform overview
              </h2>

              <p className="mt-2 text-gray-500">
                Monitor the LocalWorker platform and manage its activity.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: "Total Customers",
                  value: customers.length,
                  detail: "Registered customer accounts",
                  icon: Users,
                  color: "bg-blue-50 text-blue-600",
                },
                {
                  title: "Available Workers",
                  value: approvedWorkers,
                  detail: `${workerList.length} total worker profiles`,
                  icon: BriefcaseBusiness,
                  color: "bg-emerald-50 text-emerald-600",
                },
                {
                  title: "Total Bookings",
                  value: bookingList.length,
                  detail: `${completedBookings} completed`,
                  icon: ClipboardList,
                  color: "bg-purple-50 text-purple-600",
                },
                {
                  title: "Completed Job Value",
                  value: `₹${totalRevenue.toLocaleString("en-IN")}`,
                  detail: "Visiting charges plus approved extras; not payment revenue",
                  icon: IndianRupee,
                  color: "bg-amber-50 text-amber-600",
                },
              ].map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.title}
                    className="rounded-2xl border border-gray-100 bg-white p-5 shadow-none transition hover:-translate-y-1 hover:shadow-none"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-500">
                          {stat.title}
                        </p>
                        <h3 className="mt-3 text-3xl font-bold text-gray-900">
                          {stat.value}
                        </h3>
                      </div>

                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}
                      >
                        <Icon size={22} />
                      </div>
                    </div>

                    <p className="mt-4 text-xs text-gray-500">{stat.detail}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-none xl:col-span-2">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      Worker directory
                    </h3><p className="mt-1 text-sm text-gray-500">Review registered worker profiles and current availability.</p></div>
                    <button onClick={() => navigateToSection("workers")} className="text-sm font-semibold text-emerald-700">View all</button></div>
                    <p className="mt-5 text-sm text-gray-500">{workerList.length} registered worker profiles.</p>
              </div>

              <div className="rounded-2xl bg-blue-700 p-6 text-white shadow-none">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                  <TrendingUp size={25} />
                </div>

                <p className="mt-6 text-sm text-emerald-100">
                  Platform status
                </p>

                <h3 className="mt-2 text-2xl font-bold">Live overview</h3>

                <p className="mt-3 text-sm leading-6 text-emerald-100">
                  Records are loaded from the Spring Boot backend.
                </p>

                <div className="mt-6 flex items-center gap-2 border-t border-white/20 pt-5 text-sm">
                  <CheckCircle2 size={18} />
                  <span>Admin interface loaded</span>
                </div>
              </div>
            </div>
          </section>

          <section id="customers" hidden={activeSection !== "customers"} className="scroll-mt-28">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                CUSTOMER MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                Customers
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Search and review customer accounts.
              </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-none">
              <div className="border-b border-gray-100 p-4 sm:p-5">
                <div className="relative max-w-md">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={customerSearch}
                    onChange={(event) =>
                      setCustomerSearch(event.target.value)
                    }
                    placeholder="Search customers..."
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead className="bg-gray-50">
                    <tr>
                      {[
                        "Customer",
                        "Location",
                        "Total Bookings",
                        "Account",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {customersPage.items.map((customer) => (
                      <tr key={customer.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                              {customer.name
                                .split(" ")
                                .map((part) => part[0])
                                .join("")}
                            </div>

                            <div>
                              <p className="font-semibold text-gray-900">
                                {customer.name}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {customer.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1.5">
                            <MapPin size={15} />
                            {customer.location}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                          {customer.bookings}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                            Active
                          </span>
                        </td>
                      </tr>
                    ))}

                    {filteredCustomers.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-5 py-10 text-center text-sm text-gray-500"
                        >
                          No customers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <WorkspacePagination {...customersPage} />
            </div>
          </section>

          <section id="workers" hidden={activeSection !== "workers"} className="scroll-mt-28">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                WORKER MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                Service Professionals
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Review worker profiles and current availability.
              </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-none">
              <div className="border-b border-gray-100 p-4 sm:p-5">
                <div className="relative max-w-md">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={workerSearch}
                    onChange={(event) => setWorkerSearch(event.target.value)}
                    placeholder="Search workers..."
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-gray-50">
                    <tr>
                      {[
                        "Worker",
                        "Service",
                        "Location",
                        "Rating",
                        "Status",
                        "Actions",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {workersPage.items.map((worker) => (
                      <tr key={worker.id} className="hover:bg-gray-50">
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                              {worker.name
                                .split(" ")
                                .map((part) => part[0])
                                .join("")}
                            </div>

                            <div>
                              <p className="font-semibold text-gray-900">
                                {worker.name}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {worker.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-5 text-sm text-gray-700">
                          {worker.service}
                        </td>

                        <td className="px-5 py-5 text-sm text-gray-600">
                          {worker.location}
                        </td>

                        <td className="px-5 py-5">
                          <span className="flex items-center gap-1 text-sm font-semibold text-gray-800">
                            <Star
                              size={15}
                              className="fill-amber-400 text-amber-400"
                            />
                            {worker.rating == null ? "Not rated" : worker.rating.toFixed(1)}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(
                              worker.status,
                            )}`}
                          >
                            {worker.status}
                          </span>
                          <p className="mt-2 text-xs font-semibold">{worker.approvalStatus}</p>
                        </td>

                        <td className="px-5 py-5">
                          <button type="button" disabled={actionBusy || loading} className="rounded-lg border px-3 py-2 text-sm font-semibold" onClick={() => void changeApproval(worker, worker.approvalStatus === "APPROVED" ? "SUSPENDED" : "APPROVED")}>
                            {worker.approvalStatus === "APPROVED" ? "Suspend" : worker.approvalStatus === "SUSPENDED" ? "Reactivate" : "Approve"}
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredWorkers.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-10 text-center text-sm text-gray-500"
                        >
                          No workers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <WorkspacePagination {...workersPage} />
            </div>

            <p className="mt-3 text-xs text-gray-400">
              Availability is not an approval or suspension status. Use the approval controls to approve, suspend or reactivate workers.
            </p>
          </section>

          <section id="bookings" hidden={activeSection !== "bookings"} className="scroll-mt-28">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                BOOKING MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                All Bookings
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Monitor service requests across the platform.
              </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-none">
              <div className="border-b border-gray-100 p-4 sm:p-5">
                <div className="relative max-w-md">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={bookingSearch}
                    onChange={(event) => setBookingSearch(event.target.value)}
                    placeholder="Search bookings..."
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-gray-50">
                    <tr>
                      {[
                        "Booking ID",
                        "Customer",
                        "Worker",
                        "Service",
                        "Date",
                        "Amount",
                        "Status",
                        "Action",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {bookingsPage.items.map((booking) => (
                      <tr key={booking.id} className="hover:bg-gray-50">
                        <td className="px-5 py-5 text-sm font-semibold text-gray-800">
                          #{booking.id}
                        </td>
                        <td className="px-5 py-5 text-sm text-gray-700">
                          {booking.customer}
                        </td>
                        <td className="px-5 py-5 text-sm text-gray-700">
                          {booking.worker}
                        </td>
                        <td className="px-5 py-5 text-sm text-gray-700">
                          {booking.service}
                        </td>
                        <td className="px-5 py-5 text-sm text-gray-600">
                          {booking.date}
                        </td>
                        <td className="px-5 py-5 text-sm font-semibold text-gray-900">
                          ₹{booking.amount}
                        </td>
                        <td className="px-5 py-5">
                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(
                              booking.status,
                            )}`}
                          >
                            {booking.status}
                          </span>
                        </td>
                        <td className="px-5 py-5">
                          {["Pending", "Accepted"].includes(booking.status) ? <button type="button" disabled={actionBusy || loading} className="rounded-lg border px-3 py-2 text-sm font-semibold text-red-600" onClick={() => void cancelBooking(booking)}>Cancel booking</button> : <span className="text-xs text-gray-400">Read only</span>}
                        </td>
                      </tr>
                    ))}

                    {filteredBookings.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-5 py-10 text-center text-sm text-gray-500"
                        >
                          No bookings found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <WorkspacePagination {...bookingsPage} />
            </div>

            <p className="mt-3 text-xs text-gray-400">
              Booking records are live. Status changes remain in the existing booking workflow.
            </p>
          </section>

          </div>
          {activeSection === "services" && <AdminServices />}
          {activeSection === "payments" && <PaymentHistory />}
          <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500">
            © 2026 LocalWorker. Administration Dashboard.
            <p className="mt-2 text-xs text-gray-400">
              Records reflect the last successful refresh.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
