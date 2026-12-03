
import { Skeleton } from "./components/ui/Primitives";
import {
  ThemeProvider,
  ThemeToggle,
} from "./components/theme/ThemeProvider";

import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

import api from "./api/axios";
import ProtectedRoute from "./routes/ProtectedRoute";

// ================================
// LAZY-LOADED PUBLIC PAGES
// ================================

const Home = lazy(() => import("./pages/Home"));

const Login = lazy(() => import("./pages/Login"));

const Register = lazy(() => import("./pages/Register"));

const ForgotPassword = lazy(
  () => import("./pages/ForgotPassword")
);

const OAuthCallback = lazy(
  () => import("./pages/OAuthCallback")
);

const SelectRole = lazy(
  () => import("./pages/SelectRole")
);

// ================================
// LAZY-LOADED DASHBOARDS
// ================================

const CustomerDashboard = lazy(
  () => import("./pages/CustomerDashboard")
);

const WorkerDashboard = lazy(
  () => import("./pages/WorkerDashboard")
);

const AdminDashboard = lazy(
  () => import("./pages/AdminDashboard")
);

// ================================
// TYPES
// ================================

interface RefreshResponse {
  token?: string;
  role?: string;
  email?: string;
  name?: string;
}

// ================================
// REUSABLE LOADING COMPONENT
// ================================

function PageLoader({
  message = "Loading your page...",
}: {
  message?: string;
}) {
  return (
    <div className="lw-ui-page-loading">
      <Skeleton message={message} />
    </div>
  );
}

// ================================
// AUTHENTICATION INITIALIZATION
// ================================

// Share one refresh request across StrictMode executions.
let sessionRestorePromise: Promise<void> | null = null;

function AuthInitializer({
  children,
}: {
  children: ReactNode;
}) {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!sessionRestorePromise) {
      sessionRestorePromise = (async () => {
        // Existing access token: no restoration needed.
        if (sessionStorage.getItem("token")) {
          return;
        }

        try {
          const response = await api.post<RefreshResponse>(
            "/auth/refresh",
            {}
          );

          const data = response.data;

          if (!data.token) {
            throw new Error("No access token returned.");
          }

          sessionStorage.setItem("token", data.token);

          if (data.role) {
            sessionStorage.setItem("role", data.role);
          }

          if (data.email) {
            sessionStorage.setItem("email", data.email);
          }

          if (data.name) {
            sessionStorage.setItem("name", data.name);
          }
        } catch (error) {
          console.log("Session restoration failed:", error);

          sessionStorage.removeItem("token");
          sessionStorage.removeItem("role");
          sessionStorage.removeItem("email");
          sessionStorage.removeItem("name");
        }
      })();
    }

    let active = true;

    sessionRestorePromise.then(() => {
      if (active) {
        setInitialized(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  if (!initialized) {
    return (
      <PageLoader message="Restoring your session..." />
    );
  }

  return <>{children}</>;
}

// ================================
// 404 PAGE
// ================================

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <h1 className="text-6xl font-bold text-emerald-600">
        404
      </h1>

      <h2 className="mt-4 text-2xl font-bold text-gray-900">
        Page Not Found
      </h2>

      <p className="mt-2 text-gray-500">
        Sorry, the page you are looking for does not exist.
      </p>

      <Link
        to="/"
        className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
      >
        Back to Home
      </Link>
    </div>
  );
}

// ================================
// PUBLIC THEME TOGGLE
// ================================

function PublicThemeToggle() {
  const { pathname } = useLocation();

  const isDashboard =
    /^(\/customer\/dashboard|\/worker\/dashboard|\/admin\/dashboard)/.test(
      pathname
    );

  return pathname === "/" || isDashboard
    ? null
    : <ThemeToggle floating />;
}

// ================================
// APPLICATION ROUTES
// ================================

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <PublicThemeToggle />

        <AuthInitializer>
          <Suspense fallback={<PageLoader />}>
            <Routes>

              {/* =========================
                  PUBLIC ROUTES
              ========================= */}

              <Route path="/" element={<Home />} />

              <Route
                path="/login"
                element={<Login />}
              />

              <Route
                path="/register"
                element={<Register />}
              />

              <Route
                path="/forgot-password"
                element={<ForgotPassword />}
              />

              {/* =========================
                  GOOGLE OAUTH ROUTES
              ========================= */}

              <Route
                path="/oauth2/callback"
                element={<OAuthCallback />}
              />

              <Route
                path="/select-role"
                element={<SelectRole />}
              />

              {/* =========================
                  PROTECTED CUSTOMER ROUTE
              ========================= */}

              <Route
                path="/customer/dashboard/*"
                element={
                  <ProtectedRoute allowedRole="CUSTOMER">
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* =========================
                  PROTECTED WORKER ROUTE
              ========================= */}

              <Route
                path="/worker/dashboard/*"
                element={
                  <ProtectedRoute allowedRole="WORKER">
                    <WorkerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* =========================
                  PROTECTED ADMIN ROUTE
              ========================= */}

              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRole="ADMIN">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* =========================
                  FALLBACK ROUTE
              ========================= */}

              <Route
                path="*"
                element={<NotFound />}
              />

            </Routes>
          </Suspense>
        </AuthInitializer>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
