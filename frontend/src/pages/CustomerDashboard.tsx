import { bookingReference } from "../utils/bookingDisplay";
import { apiError } from "../utils/apiError";
import { Skeleton, SuccessNotice } from "../components/ui/Primitives";
import DashboardLayout from "../components/dashboard/DashboardLayout";
import { useCustomerProfile } from "../hooks/useCustomerProfile";
import { useCustomerBookings } from "../hooks/useCustomerBookings";
import type { Booking, Worker, ServiceOption, WorkerRating, BookingForm } from "../types/customer";
import type { BookingStatus, Review } from "../types/shared";
export type { Booking, Worker, ServiceOption, WorkerRating } from "../types/customer";
export type { BookingStatus, Review } from "../types/shared";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Ban,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  LayoutDashboard,
  MapPin,
  Plus,
  Search,
  Star,
  UserRound,
  Settings,
  X,
} from "lucide-react";
import { customerApi } from "../api/services/customerApi";
import CustomerOverview from "./customer/CustomerOverview";

const CustomerFindWorkers = lazy(() => import("./customer/CustomerFindWorkers"));
const CustomerBookings = lazy(() => import("./customer/CustomerBookings"));
const CustomerBills = lazy(() => import("./customer/CustomerBills"));
const CustomerReviews = lazy(() => import("./customer/CustomerReviews"));
const CustomerProfileSection = lazy(() => import("./customer/CustomerProfile"));
const CustomerSettings = lazy(() => import("./customer/CustomerSettings"));

const statusStyles: Record<BookingStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  ACCEPTED: "bg-blue-50 text-blue-700",
  IN_PROGRESS: "bg-purple-50 text-purple-700",
  COMPLETED: "bg-blue-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
  CANCELLED: "bg-slate-100 text-slate-600",
};

const formatStatus = (status: BookingStatus) =>
  status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatBookingDate = (date: string) => {
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return date;
  return parsedDate.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const sidebarItems = [
  { label: "Dashboard", path: "overview", icon: LayoutDashboard },
  { label: "Find Workers", path: "find-workers", icon: Search },
  { label: "My Orders", path: "bookings", icon: CalendarDays },
  { label: "My Reviews", path: "reviews", icon: Star },
  { label: "My Profile", path: "profile", icon: UserRound },
  { label: "Settings", path: "settings", icon: Settings },
];

function BookingStatusTimeline({ status }: { status: BookingStatus }) {
  const steps: { status: BookingStatus; label: string; description: string }[] = [
    { status: "PENDING", label: "Request placed", description: "Your booking request has been sent." },
    { status: "ACCEPTED", label: "Accepted", description: "The worker has accepted your request." },
    { status: "IN_PROGRESS", label: "Work in progress", description: "The service is currently underway." },
    { status: "COMPLETED", label: "Completed", description: "The service has been completed." },
  ];

  const currentIndex = steps.findIndex((step) => step.status === status);
  const isClosed = status === "REJECTED" || status === "CANCELLED";

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-slate-900">Booking progress</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[status] || statusStyles.PENDING}`}>
          {formatStatus(status)}
        </span>
      </div>

      {isClosed ? (
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-red-50 p-4">
          <Ban size={20} className="mt-0.5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-red-800">
              {status === "REJECTED" ? "This booking was rejected." : "This booking was cancelled."}
            </p>
            <p className="mt-1 text-sm text-red-700">
              {status === "REJECTED"
                ? "The worker could not accept this request. You can choose another available professional."
                : "This booking is no longer active."}
            </p>
          </div>
        </div>
      ) : (
        <ol className="mt-5 space-y-0">
          {steps.map((step, index) => {
            const isComplete = index < currentIndex;
            const isCurrent = index === currentIndex;

            return (
              <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
                {index < steps.length - 1 && (
                  <span className={`absolute left-[15px] top-8 h-[calc(100%-8px)] w-0.5 ${
                    index < currentIndex ? "bg-blue-500" : "bg-slate-200"
                  }`} />
                )}
                <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  isComplete || isCurrent
                    ? "bg-blue-600 text-white"
                    : "border-2 border-slate-200 bg-white text-slate-400"
                }`}>
                  {isComplete ? <CheckCircle2 size={17} /> : index + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className={`font-semibold ${isCurrent ? "text-emerald-700" : isComplete ? "text-slate-800" : "text-slate-400"}`}>
                    {step.label}
                    {isCurrent && <span className="ml-2 text-xs font-bold uppercase tracking-wide text-emerald-600">Current</span>}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{step.description}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

  const sectionTitles: Record<string, string> = {
    overview: "Dashboard",
    "find-workers": "Find Workers",
    bookings: "My Orders",
    bills: "My Bills",
    reviews: "My Reviews",
    profile: "My Profile",
    settings: "Settings",
  };

function CustomerDashboard() {
  const { bookings, setBookings, bookingsLoading, bookingsError, setBookingsError, loadBookings } = useCustomerBookings();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [serviceOptions, setServiceOptions] = useState<ServiceOption[]>([]);

  const [workersLoading, setWorkersLoading] = useState(true);

  const [bookingStatusFilter, setBookingStatusFilter] = useState("ALL");
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingSortOrder, setBookingSortOrder] = useState("NEWEST");
  const [bookingGroup, setBookingGroup] = useState("ALL");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [rescheduleBusy, setRescheduleBusy] = useState(false);
  const [rescheduleError, setRescheduleError] = useState("");
  const [bookingDetailsLoading, setBookingDetailsLoading] = useState(false);
  const [bookingDetailsError, setBookingDetailsError] = useState("");

  const submitReschedule = async () => {
    if (!selectedBooking || !rescheduleTime || rescheduleBusy) return;
    const id = selectedBooking.id;
    setRescheduleBusy(true);
    setRescheduleError("");
    try {
      const { data } = await customerApi.rescheduleBooking(id, rescheduleTime);
      setBookings(current => current.map(b => b.id === id ? data : b));
      setSelectedBooking(current => current?.id === id ? data : current);
      setRescheduleTime("");
    } catch (error: unknown) {
      setRescheduleError(apiError(error) || "Unable to reschedule. Choose another future time.");
    } finally { setRescheduleBusy(false); }
  };
  const openBookingDetails = async (bookingId: number) => {
    setRescheduleTime("");
    setRescheduleError("");
    setBookingDetailsLoading(true);
    setBookingDetailsError("");
    setSelectedBooking(null);
    try {
      const response = await customerApi.getBooking(bookingId);
      setSelectedBooking(response.data);
    } catch (error) {
      console.error("Unable to load booking details:", error);
      setBookingDetailsError("Unable to load booking details. Please try again.");
    } finally {
      setBookingDetailsLoading(false);
    }
  };

  const [workersError, setWorkersError] = useState("");

  const [cancellingBookingId, setCancellingBookingId] = useState<number | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancellationError, setCancellationError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [location, setLocation] = useState("");
  const [selectedService, setSelectedService] = useState("All Services");
  const routerLocation = useLocation();
  const navigate = useNavigate();
  const currentSection = routerLocation.pathname.split("/").filter(Boolean).at(-1) ?? "overview";
  const [bookingMinimum] = useState(() => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16));
  const activeSection = sectionTitles[currentSection] ?? "Dashboard";
  useEffect(() => {
    const initial = window.setTimeout(() => {
    if (currentSection !== "find-workers" || !routerLocation.search) return;
    const params = new URLSearchParams(routerLocation.search);
    setSearchTerm(params.get("search") ?? "");
    setLocation(params.get("location") ?? "");
    setSelectedService(params.get("service") ?? "All Services");
    }, 0);
    return () => window.clearTimeout(initial);
  }, [currentSection, routerLocation.search]);

  const { customerProfile, profileLoading, profileEditing, profileSaving, profileError, profileSuccess, profileForm, setProfileForm, setProfileError, setProfileSuccess, setProfileEditing, loadCustomerProfile, saveCustomerProfile } = useCustomerProfile(currentSection);

  const workersRequestInFlight = useRef(false);
  const workersLoaded = useRef(false);

  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [workerRatings, setWorkerRatings] = useState<Record<number, WorkerRating>>({});

  const [selectedWorkerProfile, setSelectedWorkerProfile] = useState<Worker | null>(null);
  const [workerProfileLoading, setWorkerProfileLoading] = useState(false);
  const [workerProfileError, setWorkerProfileError] = useState("");
  const [workerProfileReviews, setWorkerProfileReviews] = useState<Review[]>([]);

  const [bookingWorker, setBookingWorker] = useState<Worker | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingFormError, setBookingFormError] = useState("");
  const [bookingFormSuccess, setBookingFormSuccess] = useState("");
  const [bookingForm, setBookingForm] = useState<BookingForm>({
    scheduledAt: "",
    address: "",
    problemDescription: "",
    serviceId: "",
  });

  const customerName =
    customerProfile?.name || sessionStorage.getItem("name") || "Customer";

  useEffect(() => {
    if (routerLocation.pathname === "/customer/dashboard") {
      navigate("/customer/dashboard/overview", { replace: true });
    } else if (!sectionTitles[currentSection]) {
      navigate("/customer/dashboard/overview", { replace: true });
    }
  }, [routerLocation.pathname, currentSection, navigate]);

  const loadMyReviews = useCallback(async () => {
    const workerIds = [...new Set(bookings.map((booking) => booking.workerId).filter(Boolean))];
    if (workerIds.length === 0) {
      setMyReviews([]);
      return;
    }

    setReviewsLoading(true);
    setReviewsError("");
    try {
      const responses = await Promise.all(
        workerIds.map((workerId) =>
          customerApi.getReviews(workerId),
        ),
      );
      const customerId = customerProfile?.id ?? bookings[0]?.customerId;
      const ownReviews = responses
        .flatMap((response) => response.data ?? [])
        .filter((review) => customerId != null && review.customerId === customerId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setMyReviews(ownReviews);
    } catch (error) {
      console.error("Failed to load customer reviews:", error);
      setReviewsError("Could not load your reviews. Please try again.");
    } finally {
      setReviewsLoading(false);
    }
  }, [bookings, customerProfile]);

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reviewBooking || reviewSubmitting) return;

    setReviewSubmitting(true);
    setReviewsError("");
    try {
      await customerApi.submitReview({
        bookingId: reviewBooking.id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewBooking(null);
      setReviewRating(5);
      setReviewComment("");
      await loadMyReviews();
    } catch (error: unknown) {
      console.error("Failed to submit review:", error);
      setReviewsError(
        apiError(error) ||
          "Could not submit your review. Make sure this booking is completed and has not already been reviewed.",
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const loadWorkersAndServices = useCallback(async () => {
    if (workersRequestInFlight.current) return;
    workersRequestInFlight.current = true;
    setWorkersLoading(true);
    setWorkersError("");
    try {
      const [workersResponse, servicesResponse] = await Promise.all([
        customerApi.getWorkers(),
        customerApi.getServices(),
      ]);

      const normalizedWorkers = (workersResponse.data ?? []).map((worker) => ({
        ...worker,
        services: Array.isArray(worker.services) ? worker.services : [],
      }));

      setWorkers(normalizedWorkers);
      setServiceOptions(Array.isArray(servicesResponse.data) ? servicesResponse.data : []);

      const ratingEntries = await Promise.all(
        normalizedWorkers.map(async (worker) => {
          try {
            const [ratingResponse, countResponse] = await Promise.all([
              customerApi.getRating(worker.id),
              customerApi.getReviewCount(worker.id),
            ]);
            return [worker.id, {
              averageRating: Number(ratingResponse.data?.averageRating ?? 0),
              reviewCount: Number(countResponse.data?.reviewCount ?? 0),
            }] as const;
          } catch {
            return [worker.id, { averageRating: 0, reviewCount: 0 }] as const;
          }
        }),
      );
      setWorkerRatings(Object.fromEntries(ratingEntries));
      workersLoaded.current = true;
    } catch (error) {
      console.error("Failed to load workers or services:", error);
      setWorkersError(
        "Could not load professionals. Confirm that the backend is running and customer access to GET /api/workers is enabled.",
      );
    } finally {
      workersRequestInFlight.current = false;
      setWorkersLoading(false);
    }
  }, []);


  useEffect(() => {
    if (currentSection === "find-workers" && !workersLoaded.current) {
      void loadWorkersAndServices();
    }
  }, [currentSection, loadWorkersAndServices]);

  useEffect(() => {
    const initial = window.setTimeout(() => {
    if (bookings.length > 0) {
      void loadMyReviews();
    } else {
      setMyReviews([]);
    }
    }, 0);
    return () => window.clearTimeout(initial);
  }, [bookings, loadMyReviews]);

  const cancelBooking = async () => {
    if (!bookingToCancel || cancellingBookingId !== null) return;

    const reason = cancellationReason.trim();
    if (!reason) {
      setCancellationError("Please enter a reason for cancelling this booking.");
      return;
    }

    setCancellingBookingId(bookingToCancel.id);
    setCancellationError("");
    setBookingsError("");

    try {
      const response = await customerApi.cancelBooking(bookingToCancel.id, { reason },
      );

      setBookings((current) =>
        current.map((booking) =>
          booking.id === bookingToCancel.id ? response.data : booking,
        ),
      );

      if (selectedBooking?.id === bookingToCancel.id) {
        setSelectedBooking(response.data);
      }

      setBookingToCancel(null);
      setCancellationReason("");
    } catch (error: unknown) {
      console.error("Failed to cancel booking:", error);
      setCancellationError(
        apiError(error) ||
          "Could not cancel this booking. Only pending or accepted bookings can be cancelled.",
      );
    } finally {
      setCancellingBookingId(null);
    }
  };

  const openWorkerProfile = async (worker: Worker) => {
    setSelectedWorkerProfile(worker);
    setWorkerProfileLoading(true);
    setWorkerProfileError("");
    setWorkerProfileReviews([]);
    try {
      const [profileResponse, reviewsResponse] = await Promise.all([
        customerApi.getWorker(worker.id),
        customerApi.getReviews(worker.id),
      ]);
      setSelectedWorkerProfile(profileResponse.data);
      setWorkerProfileReviews(reviewsResponse.data ?? []);
    } catch (error) {
      console.error("Failed to load worker profile:", error);
      setWorkerProfileError("Could not load the complete worker profile. Please try again.");
    } finally {
      setWorkerProfileLoading(false);
    }
  };

  const openBookingForm = (worker: Worker) => {
    const workerServices = Array.isArray(worker.services) ? worker.services : [];

    setSelectedWorkerProfile(null);
    setBookingWorker({ ...worker, services: workerServices });
    setBookingFormError("");
    setBookingFormSuccess("");
    setBookingForm({
      scheduledAt: "",
      address: "",
      problemDescription: "",
      serviceId: workerServices[0] ? String(workerServices[0].id) : "",
    });
  };

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!bookingWorker) return;

    const workerServices = bookingWorker.services ?? [];
    const selectedWorkerService = workerServices.find(
      (service) => service.id === Number(bookingForm.serviceId),
    );

    if (!selectedWorkerService) {
      setBookingFormError(
        "This worker does not provide the selected service. Please choose one of their listed services.",
      );
      return;
    }

    setBookingSubmitting(true);
    setBookingFormError("");
    setBookingFormSuccess("");

    try {
      const response = await customerApi.createBooking({
        workerId: bookingWorker.id,
        serviceId: Number(bookingForm.serviceId),
        scheduledAt: bookingForm.scheduledAt,
        address: bookingForm.address.trim(),
        problemDescription: bookingForm.problemDescription.trim(),
      });

      setBookings((current) => [response.data, ...current]);
      setBookingWorker(null);
      setBookingFormSuccess(`Booking #${response.data.accountBookingNumber ?? response.data.id} created successfully.`);
      setBookingForm({
        scheduledAt: "",
        address: "",
        problemDescription: "",
        serviceId: "",
      });
      await loadBookings();
      navigate("/customer/dashboard/bookings");
    } catch (error: unknown) {
      console.error("Failed to create booking:", error);
      setBookingFormError(
        apiError(error) ||
          "Could not create the booking. Please confirm the worker is available and try again.",
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const filteredBookings = useMemo(() => {
    const terminalStatuses: BookingStatus[] = ["COMPLETED", "REJECTED", "CANCELLED"];
    const query = bookingSearch.trim().toLowerCase();

    return bookings
      .filter((booking) => {
        const matchesStatus =
          bookingStatusFilter === "ALL" || booking.status === bookingStatusFilter;

        const matchesGroup =
          bookingGroup === "ALL" ||
          (bookingGroup === "ACTIVE" && !terminalStatuses.includes(booking.status)) ||
          (bookingGroup === "PAST" && terminalStatuses.includes(booking.status));

        const matchesSearch =
          !query ||
          (booking.workerName || "").toLowerCase().includes(query) ||
          (booking.serviceName || "").toLowerCase().includes(query) ||
          String(booking.accountBookingNumber ?? booking.id).includes(query.replace(/^#/, ""));

        return matchesStatus && matchesGroup && matchesSearch;
      })
      .sort((a, b) => {
        return bookingSortOrder === "OLDEST" ? a.id - b.id : b.id - a.id;
      });
  }, [bookings, bookingStatusFilter, bookingSearch, bookingSortOrder, bookingGroup]);



  const pendingBookingsCount = bookings.filter((booking) => booking.status === "PENDING").length;
  const completedBookingsCount = bookings.filter((booking) => booking.status === "COMPLETED").length;

  const filteredWorkers = useMemo(() => {
    return workers.filter((worker) => {
      const name = (worker.name || "").toLowerCase();
      const description = (worker.description || "").toLowerCase();
      const workerLocation = (worker.location || "").toLowerCase();

      const matchesSearch =
        name.includes(searchTerm.toLowerCase()) ||
        description.includes(searchTerm.toLowerCase()) ||
        (worker.services ?? []).some(service => service.name.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesLocation =
        location.trim() === "" ||
        workerLocation.includes(location.toLowerCase());

      const matchesService =
        selectedService === "All Services" ||
        (worker.services ?? []).some(
          (service) =>
            service.name.toLowerCase().includes(selectedService.toLowerCase()),
        );

      return matchesSearch && matchesLocation && matchesService;
    });
  }, [workers, searchTerm, location, selectedService]);

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "W";

  const getProfileImageUrl = (path: string | null) => {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `http://localhost:8080${path.startsWith("/") ? path : `/${path}`}`;
  };

  return (
    <DashboardLayout title={activeSection} description="Manage your services and account." navItems={sidebarItems} basePath="/customer/dashboard" userName={customerName} roleLabel="Customer">
          <Suspense fallback={
            <Skeleton message="Loading dashboard section…"/>
          }>
            {activeSection === "My Profile" ? (
              <CustomerProfileSection
                  customerProfile={customerProfile}
                  profileEditing={profileEditing}
                  profileLoading={profileLoading}
                  profileError={profileError}
                  profileSuccess={profileSuccess}
                  profileForm={profileForm}
                  profileSaving={profileSaving}
                  setProfileForm={setProfileForm}
                  setProfileError={setProfileError}
                  setProfileSuccess={setProfileSuccess}
                  setProfileEditing={setProfileEditing}
                  loadCustomerProfile={loadCustomerProfile}
                  saveCustomerProfile={saveCustomerProfile}
                  initials={initials}
              />
            ) : activeSection === "My Bills" ? (
              <CustomerBills bookings={bookings} />
            ) : activeSection === "My Reviews" ? (
              <CustomerReviews myReviews={myReviews} reviewsError={reviewsError} reviewsLoading={reviewsLoading} />
            ) : activeSection === "Settings" ? (
              <CustomerSettings />
            ) : (
              <>
                {currentSection === "overview" && (
                  <CustomerOverview
                    totalBookings={bookings.length}
                    pendingBookings={pendingBookingsCount}
                    completedBookings={completedBookingsCount}
                    reviewsGiven={myReviews.length}
                    loading={bookingsLoading || reviewsLoading}
                    onFindWorkers={() => navigate("/customer/dashboard/find-workers")}
                  />
                )}
                {currentSection === "bookings" && (
                  <CustomerBookings
                  bookings={bookings}
                  bookingsError={bookingsError}
                  bookingsLoading={bookingsLoading}
                  loadBookings={loadBookings}
                  bookingSearch={bookingSearch}
                  setBookingSearch={setBookingSearch}
                  bookingStatusFilter={bookingStatusFilter}
                  setBookingStatusFilter={setBookingStatusFilter}
                  bookingGroup={bookingGroup}
                  setBookingGroup={setBookingGroup}
                  bookingSortOrder={bookingSortOrder}
                  setBookingSortOrder={setBookingSortOrder}
                  filteredBookings={filteredBookings}
                  statusStyles={statusStyles}
                  cancellingBookingId={cancellingBookingId}
                  setBookingToCancel={setBookingToCancel}
                  setCancellationReason={setCancellationReason}
                  setCancellationError={setCancellationError}
                  myReviews={myReviews}
                  setReviewBooking={setReviewBooking}
                  setReviewRating={setReviewRating}
                  setReviewComment={setReviewComment}
                  setReviewsError={setReviewsError}
                  openBookingDetails={openBookingDetails}
                  formatBookingDate={formatBookingDate}
                  navigate={navigate}
                    formatStatus={(status) => status ? formatStatus(status as BookingStatus) : "Unknown"}
                  />
                )}
                {currentSection === "find-workers" && (
                  <CustomerFindWorkers
                  workers={workers}
                  workersLoading={workersLoading}
                  workersError={workersError}
                  filteredWorkers={filteredWorkers}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  location={location}
                  setLocation={setLocation}
                  selectedService={selectedService}
                  setSelectedService={setSelectedService}
                  serviceOptions={serviceOptions}
                  workerRatings={workerRatings}
                  getProfileImageUrl={getProfileImageUrl}
                  initials={initials}
                  openWorkerProfile={openWorkerProfile}
                  openBookingForm={openBookingForm}
                  loadWorkersAndServices={loadWorkersAndServices}
                  />
                )}
              </>
            )}
          </Suspense>
          {activeSection !== "My Profile" && activeSection !== "My Bills" && activeSection !== "My Reviews" && activeSection !== "Settings" && (
            <>
          {selectedWorkerProfile && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedWorkerProfile(null); }}>
              <section role="dialog" aria-modal="true" aria-labelledby="worker-profile-title" className="my-8 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
                <div className="relative bg-gradient-to-r from-blue-700 to-blue-500 p-6 text-white sm:p-8">
                  <button type="button" aria-label="Close worker profile" onClick={() => setSelectedWorkerProfile(null)} className="absolute right-4 top-4 rounded-xl bg-white/15 p-2 hover:bg-white/25"><X size={20} /></button>
                  <div className="flex flex-col items-center gap-4 pr-8 sm:flex-row">
                    {getProfileImageUrl(selectedWorkerProfile.profileImage) ? <img src={getProfileImageUrl(selectedWorkerProfile.profileImage) || ""} alt={selectedWorkerProfile.name} className="h-24 w-24 rounded-3xl border-4 border-white/30 object-cover" /> : <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/20 text-3xl font-extrabold">{initials(selectedWorkerProfile.name || "Worker")}</div>}
                    <div className="text-center sm:text-left">
                      <p className="text-sm font-semibold uppercase tracking-wider text-emerald-100">Professional profile</p>
                      <h2 id="worker-profile-title" className="mt-1 text-2xl font-extrabold">{selectedWorkerProfile.name}</h2>
                      <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${selectedWorkerProfile.available ? "bg-white text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{selectedWorkerProfile.available ? "Available for bookings" : "Currently unavailable"}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-6 p-6 sm:p-8">
                  {workerProfileLoading ? <p className="py-8 text-center text-sm text-slate-500">Loading complete profile...</p> : (
                    <>
                      {workerProfileError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{workerProfileError}</p>}
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl bg-slate-50 p-4"><MapPin size={18} className="text-emerald-600" /><p className="mt-2 text-xs text-slate-500">Location</p><p className="mt-1 font-bold text-slate-800">{selectedWorkerProfile.location || "Not provided"}</p></div>
                        <div className="rounded-2xl bg-slate-50 p-4"><BriefcaseBusiness size={18} className="text-emerald-600" /><p className="mt-2 text-xs text-slate-500">Experience</p><p className="mt-1 font-bold text-slate-800">{selectedWorkerProfile.experience} years</p></div>
                        <div className="rounded-2xl bg-slate-50 p-4"><Star size={18} className="text-amber-500" /><p className="mt-2 text-xs text-slate-500">Customer rating</p><p className="mt-1 font-bold text-slate-800">{(workerRatings[selectedWorkerProfile.id]?.averageRating ?? 0) > 0 ? workerRatings[selectedWorkerProfile.id].averageRating.toFixed(1) : "New"} / 5</p><p className="text-xs text-slate-500">{workerRatings[selectedWorkerProfile.id]?.reviewCount ?? 0} reviews</p></div>
                      </div>
                      <div><h3 className="font-extrabold text-slate-900">About</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{selectedWorkerProfile.description || "This professional has not added a description yet."}</p></div>
                      <div><h3 className="font-extrabold text-slate-900">Services offered</h3><div className="mt-3 flex flex-wrap gap-2">{(selectedWorkerProfile.services ?? []).length ? selectedWorkerProfile.services.map(service => <span key={service.id} className="rounded-full bg-blue-50 px-3 py-2 text-sm font-semibold text-emerald-700">{service.name}</span>) : <p className="text-sm text-slate-500">No services listed.</p>}</div></div>
                      <div><div className="flex items-center justify-between"><h3 className="font-extrabold text-slate-900">Customer reviews</h3><span className="text-xs text-slate-500">{workerProfileReviews.length} total</span></div>
                        {workerProfileReviews.length ? <div className="mt-3 space-y-3">{workerProfileReviews.slice(0, 5).map(review => <article key={review.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><span className="text-sm font-bold text-slate-800">Booking #{review.bookingId}</span><span className="flex items-center gap-1 text-sm font-bold text-amber-600"><Star size={15} className="fill-amber-400 text-amber-400" />{review.rating}/5</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{review.comment || "No written comment."}</p><p className="mt-2 text-xs text-slate-400">{new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p></article>)}</div> : <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No reviews yet. Be the first to share your experience after a completed booking.</p>}
                      </div>
                      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={() => setSelectedWorkerProfile(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Close</button><button type="button" disabled={!selectedWorkerProfile.available || !(selectedWorkerProfile.services ?? []).length} onClick={() => openBookingForm(selectedWorkerProfile)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">Book Now <ArrowRight size={16} /></button></div>
                    </>
                  )}
                </div>
              </section>
            </div>
          )}

          {reviewBooking && (
            <div className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
              <section role="dialog" aria-modal="true" aria-labelledby="review-form-title" className="my-8 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold uppercase tracking-wide text-amber-600">Share your experience</p>
                    <h2 id="review-form-title" className="mt-2 text-2xl font-extrabold text-slate-900">Review your service</h2>
                    <p className="mt-1 text-sm text-slate-500">{reviewBooking.workerName || `Worker #${reviewBooking.workerId}`} · Booking #{reviewBooking.accountBookingNumber ?? reviewBooking.id}</p>
                  </div>
                  <button type="button" aria-label="Close review form" onClick={() => setReviewBooking(null)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
                </div>
                {reviewsError && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{reviewsError}</p>}
                <form onSubmit={submitReview} className="mt-6 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">Your rating</label>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: 5 }, (_, index) => (
                        <button key={index} type="button" onClick={() => setReviewRating(index + 1)} aria-label={`Rate ${index + 1} stars`} className="rounded-lg p-1 transition hover:scale-110">
                          <Star size={32} className={index < reviewRating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
                        </button>
                      ))}
                      <span className="ml-2 text-sm font-bold text-slate-700">{reviewRating}/5</span>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="review-comment" className="mb-2 block text-sm font-semibold text-slate-700">Comment (optional)</label>
                    <textarea id="review-comment" rows={4} maxLength={1000} value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} placeholder="Tell others about your experience..." className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                    <p className="mt-1 text-right text-xs text-slate-400">{reviewComment.length}/1000</p>
                  </div>
                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button type="button" onClick={() => setReviewBooking(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Cancel</button>
                    <button type="submit" disabled={reviewSubmitting} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">{reviewSubmitting ? "Submitting..." : "Submit review"}</button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {bookingWorker && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
              <section role="dialog" aria-modal="true" aria-labelledby="booking-form-title" className="my-8 w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold uppercase tracking-wide text-emerald-600">New service request</p>
                    <h2 id="booking-form-title" className="mt-2 text-2xl font-extrabold text-slate-900">Book {bookingWorker.name}</h2>
                    <p className="mt-1 text-sm text-slate-500">{bookingWorker.description || "Local service professional"}</p>
                  </div>
                  <button type="button" aria-label="Close booking form" onClick={() => setBookingWorker(null)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
                </div>

                {bookingFormError && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{bookingFormError}</div>}

                <form onSubmit={submitBooking} className="mt-6 space-y-5">
                  <div>
                    <label htmlFor="booking-service" className="mb-2 block text-sm font-semibold text-slate-700">Service required</label>
                    <select id="booking-service" required value={bookingForm.serviceId} onChange={(event) => setBookingForm((current) => ({ ...current, serviceId: event.target.value }))} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500">
                      <option value="">Select a service</option>
                      {(bookingWorker.services ?? []).map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="booking-scheduled-at" className="mb-2 block text-sm font-semibold text-slate-700">Date and time</label>
                    <p id="booking-slot-note" className="text-xs text-slate-500">India time (IST); one-hour appointment window.</p>
                    <input id="booking-scheduled-at" type="datetime-local" required min={bookingMinimum} aria-describedby="booking-slot-note" value={bookingForm.scheduledAt} onChange={(event) => setBookingForm((current) => ({ ...current, scheduledAt: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div>
                    <label htmlFor="booking-address" className="mb-2 block text-sm font-semibold text-slate-700">Service address</label>
                    <input id="booking-address" type="text" required minLength={5} maxLength={250} value={bookingForm.address} onChange={(event) => setBookingForm((current) => ({ ...current, address: event.target.value }))} placeholder="House/flat, street, area, city" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div>
                    <label htmlFor="booking-problem" className="mb-2 block text-sm font-semibold text-slate-700">Describe the problem</label>
                    <textarea id="booking-problem" required minLength={5} maxLength={1000} rows={4} value={bookingForm.problemDescription} onChange={(event) => setBookingForm((current) => ({ ...current, problemDescription: event.target.value }))} placeholder="Explain what service you need..." className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button type="button" onClick={() => setBookingWorker(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Cancel</button>
                    <button type="submit" disabled={bookingSubmitting || !bookingForm.serviceId || (bookingWorker.services ?? []).length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
                      <Plus size={17} /> {bookingSubmitting ? "Submitting..." : "Submit booking"}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {bookingFormSuccess && (
            <SuccessNotice onDismiss={() => setBookingFormSuccess("")}>{bookingFormSuccess}</SuccessNotice>
          )}

          {(bookingDetailsLoading || bookingDetailsError || selectedBooking) && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" onClick={() => { setSelectedBooking(null); setBookingDetailsError(""); }}>
              <section role="dialog" aria-modal="true" aria-labelledby="customer-booking-details-title" className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">Booking information</p>
                    <h2 id="customer-booking-details-title" className="mt-1 text-2xl font-extrabold text-slate-900">Booking details</h2>
                  </div>
                  <button type="button" onClick={() => { setSelectedBooking(null); setBookingDetailsError(""); }} aria-label="Close details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
                </div>
                {bookingDetailsLoading ? <p className="py-12 text-center text-sm text-slate-500">Loading booking details...</p> :
                  bookingDetailsError ? <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{bookingDetailsError}</p> :
                  selectedBooking && <>
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
                      <span className="font-bold text-slate-900">{bookingReference(selectedBooking.id)}</span>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[selectedBooking.status] || statusStyles.PENDING}`}>{formatStatus(selectedBooking.status)}</span>
                    </div>
                    <BookingStatusTimeline status={selectedBooking.status} />
                    {selectedBooking.status === "PENDING" && <section className="mt-4 rounded-xl border border-slate-200 p-4 space-y-3">
                      <h3 className="font-semibold">Reschedule appointment</h3>
                      <p className="text-sm text-slate-500">Choose a new time in IST. Each appointment reserves one hour.</p>
                      <label htmlFor="reschedule-time" className="block text-sm">New appointment time</label>
                      <input id="reschedule-time" type="datetime-local" value={rescheduleTime} onChange={e => setRescheduleTime(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3" />
                      {rescheduleError && <p role="alert" className="text-sm text-red-600">{rescheduleError}</p>}
                      <button type="button" disabled={!rescheduleTime || rescheduleBusy} onClick={() => void submitReschedule()} className="rounded-xl bg-emerald-600 px-4 py-2 text-white disabled:opacity-50">{rescheduleBusy ? "Saving…" : "Save new time"}</button>
                    </section>}
                    {(selectedBooking.status === "CANCELLED" || selectedBooking.status === "REJECTED") && (
                      <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 p-4">
                        <h3 className="font-bold text-red-900">
                          {selectedBooking.status === "CANCELLED" ? "Cancellation reason" : "Rejection reason"}
                        </h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-red-800">
                          {(selectedBooking.status === "CANCELLED"
                            ? selectedBooking.cancellationReason
                            : selectedBooking.rejectionReason) || "No reason was provided."}
                        </p>
                        {(selectedBooking.cancelledAt || selectedBooking.rejectedAt) && (
                          <p className="mt-2 text-xs text-red-700">
                            {formatBookingDate(
                              (selectedBooking.status === "CANCELLED"
                                ? selectedBooking.cancelledAt
                                : selectedBooking.rejectedAt) || "",
                            )}
                          </p>
                        )}
                      </div>
                    )}
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div><p className="text-xs font-semibold uppercase text-slate-400">Service</p><p className="mt-1 font-semibold text-slate-800">{selectedBooking.serviceName}</p></div>
                      <div><p className="text-xs font-semibold uppercase text-slate-400">Scheduled</p><p className="mt-1 font-semibold text-slate-800">{formatBookingDate(selectedBooking.scheduledAt)}</p></div>
                      <div className="sm:col-span-2"><p className="text-xs font-semibold uppercase text-slate-400">Service address</p><p className="mt-1 text-sm text-slate-700">{selectedBooking.address}</p></div>
                      <div className="sm:col-span-2"><p className="text-xs font-semibold uppercase text-slate-400">Problem description</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{selectedBooking.problemDescription || "No description provided."}</p></div>
                    </div>
                    <div className="mt-6 rounded-2xl border border-emerald-100 p-5">
                      <h3 className="font-bold text-slate-900">Your service professional</h3>
                      <p className="mt-3 font-semibold text-slate-800">{selectedBooking.workerName || `Worker #${selectedBooking.workerId}`}</p>
                      <p className="mt-1 text-sm text-slate-600">{selectedBooking.workerEmail || "Email not available"}</p>
                      <p className="mt-1 text-sm text-slate-600">{selectedBooking.workerPhone || "Phone not available"}</p>
                      {selectedBooking.workerLocation && <p className="mt-1 text-sm text-slate-600">{selectedBooking.workerLocation}</p>}
                      {selectedBooking.workerExperience != null && <p className="mt-1 text-sm text-slate-600">{selectedBooking.workerExperience} years experience</p>}
                    </div>
                    {selectedBooking.status === "COMPLETED" && <div className="mt-6 border-t border-slate-200 pt-5"><CustomerBills key={selectedBooking.id} bookings={[selectedBooking]} /></div>}
                  </>}
              </section>
            </div>
          )}

          {bookingToCancel && (
            <div
              className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4"
              onClick={() => {
                if (cancellingBookingId === null) {
                  setBookingToCancel(null);
                  setCancellationReason("");
                  setCancellationError("");
                }
              }}
            >
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="cancel-booking-title"
                className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-red-600">Booking cancellation</p>
                    <h2 id="cancel-booking-title" className="mt-1 text-xl font-extrabold text-slate-900">
                      Cancel booking #{bookingToCancel.id}?
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Please tell the worker why you need to cancel this booking.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close cancellation dialog"
                    disabled={cancellingBookingId !== null}
                    onClick={() => {
                      setBookingToCancel(null);
                      setCancellationReason("");
                      setCancellationError("");
                    }}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <X size={20} />
                  </button>
                </div>

                <label htmlFor="cancellation-reason" className="mt-5 block text-sm font-semibold text-slate-700">
                  Reason for cancellation
                </label>
                <textarea
                  id="cancellation-reason"
                  value={cancellationReason}
                  onChange={(event) => {
                    setCancellationReason(event.target.value);
                    setCancellationError("");
                  }}
                  maxLength={1000}
                  rows={4}
                  placeholder="Enter your reason..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  disabled={cancellingBookingId !== null}
                />
                <div className="mt-1 flex justify-between text-xs text-slate-400">
                  <span>Required · Maximum 1,000 characters</span>
                  <span>{cancellationReason.length}/1000</span>
                </div>

                {cancellationError && (
                  <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    {cancellationError}
                  </p>
                )}

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={cancellingBookingId !== null}
                    onClick={() => {
                      setBookingToCancel(null);
                      setCancellationReason("");
                      setCancellationError("");
                    }}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Keep booking
                  </button>
                  <button
                    type="button"
                    onClick={() => void cancelBooking()}
                    disabled={cancellingBookingId !== null || !cancellationReason.trim()}
                    className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cancellingBookingId !== null ? "Cancelling..." : "Confirm cancellation"}
                  </button>
                </div>
              </section>
            </div>
          )}

          <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-400">
            © {new Date().getFullYear()} LocalWorker. Connecting communities with local professionals.
          </footer>
            </>
          )}
    </DashboardLayout>
  );
}

export default CustomerDashboard;

