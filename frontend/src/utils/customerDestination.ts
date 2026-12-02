export function consumeCustomerDestination(): string {
  const pending = sessionStorage.getItem("pendingWorkerSearch");
  sessionStorage.removeItem("pendingWorkerSearch");
  return pending ? `/customer/dashboard/find-workers?${new URLSearchParams(pending).toString()}` : "/customer/dashboard";
}
