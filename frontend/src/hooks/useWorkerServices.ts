import { useEffect, useRef, useState } from "react";
import type { ServiceItem } from "../types/worker";
import { workerApi } from "../api/services/workerApi";

export function useWorkerServices(activeSection: string) {
  const [workerServices, setWorkerServices] = useState<ServiceItem[]>([]);
  const [serviceCatalog, setServiceCatalog] = useState<ServiceItem[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [serviceActionLoading, setServiceActionLoading] = useState<number | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedServicePrice, setSelectedServicePrice] = useState("");
  const [showAddService, setShowAddService] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [editingServicePrice, setEditingServicePrice] = useState("");

  const servicesRequest = useRef<Promise<void> | null>(null);
  const loadWorkerServices = (showLoading = true): Promise<void> => {
    if (servicesRequest.current) return servicesRequest.current;
    const request = (async () => {
    try {
      if (showLoading) setServicesLoading(true);
      setServicesError("");

      const [offeringsResponse, catalogResponse] = await Promise.all([
        workerApi.getOfferings(),
        workerApi.getServices(),
      ]);

      const mappedOfferings: ServiceItem[] = offeringsResponse.data.map((offering) => ({
        id: offering.serviceId,
        name: offering.serviceName,
        description: offering.serviceDescription ?? "",
        price: offering.price,
        active: offering.active,
      }));

      setWorkerServices(mappedOfferings);
      setServiceCatalog(catalogResponse.data);
    } catch (error) {
      console.error("Unable to load worker service offerings:", error);
      setServicesError("Unable to load your services and prices. Please try again.");
    } finally {
      if (showLoading) setServicesLoading(false);
    }
    })();
    servicesRequest.current = request;
    void request.finally(() => { servicesRequest.current = null; });
    return request;
  };

  useEffect(() => {
    if (activeSection === "services") void loadWorkerServices();
  }, [activeSection]);

  const addWorkerService = async () => {
    const serviceId = Number(selectedServiceId);
    const price = Number(selectedServicePrice);

    if (!serviceId || !Number.isFinite(price) || price < 1 || serviceActionLoading !== null) {
      setServicesError("Select a service and enter a valid price of at least ₹1.");
      return;
    }

    try {
      setServiceActionLoading(serviceId);
      setServicesError("");

      await workerApi.addOffering({
        serviceId,
        price,
      });

      setSelectedServiceId("");
      setSelectedServicePrice("");
      setShowAddService(false);
      await loadWorkerServices(false);
    } catch (error) {
      console.error("Unable to add worker service offering:", error);
      setServicesError(
        "Unable to add this service. It may already exist, or the price may be invalid.",
      );
    } finally {
      setServiceActionLoading(null);
    }
  };

  const startEditingServicePrice = (service: ServiceItem) => {
    setEditingServiceId(service.id);
    setEditingServicePrice(service.price === null ? "" : String(service.price));
    setServicesError("");
  };

  const updateWorkerServicePrice = async (serviceId: number) => {
    const price = Number(editingServicePrice);

    if (!Number.isFinite(price) || price < 1 || serviceActionLoading !== null) {
      setServicesError("Enter a valid price of at least ₹1.");
      return;
    }

    try {
      setServiceActionLoading(serviceId);
      setServicesError("");

      await workerApi.updateOffering(serviceId, {
        serviceId,
        price,
      });

      setEditingServiceId(null);
      setEditingServicePrice("");
      await loadWorkerServices(false);
    } catch (error) {
      console.error("Unable to update service price:", error);
      setServicesError("Unable to update this price. Please try again.");
    } finally {
      setServiceActionLoading(null);
    }
  };

  const removeWorkerService = async (serviceId: number) => {
    if (serviceActionLoading !== null) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove this service from your profile?",
    );
    if (!confirmed) return;

    try {
      setServiceActionLoading(serviceId);
      setServicesError("");

      await workerApi.deleteOffering(serviceId);
      await loadWorkerServices(false);
    } catch (error) {
      console.error("Unable to remove worker service offering:", error);
      setServicesError("Unable to remove this service. Please try again.");
    } finally {
      setServiceActionLoading(null);
    }
  };

  const availableServices = serviceCatalog.filter(
    (service) => !workerServices.some((assigned) => assigned.id === service.id),
  );

  return { workerServices, servicesLoading, servicesError, serviceActionLoading, selectedServiceId, selectedServicePrice, showAddService, editingServiceId, editingServicePrice, availableServices, loadWorkerServices, addWorkerService, startEditingServicePrice, updateWorkerServicePrice, removeWorkerService, setShowAddService, setSelectedServiceId, setSelectedServicePrice, setEditingServicePrice, setEditingServiceId };
}
