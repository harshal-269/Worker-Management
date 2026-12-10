import { apiError } from "../utils/apiError";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { CustomerProfile } from "../types/customer";
import { customerApi } from "../api/services/customerApi";

export function useCustomerProfile(currentSection: string) {
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileForm, setProfileForm] = useState({ name: "", phone: "" });
  const loadCustomerProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError("");
    try {
      const response = await customerApi.getProfile();
      setCustomerProfile(response.data);
      setProfileForm({
        name: response.data.name ?? "",
        phone: response.data.phone ?? "",
      });
      localStorage.setItem("name", response.data.name);
      localStorage.setItem("email", response.data.email);
    } catch (error) {
      console.error("Failed to load customer profile:", error);
      setProfileError(
        "We could not load your profile. Please refresh the page or sign in again.",
      );
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => {
    if (currentSection === "profile") {
      setProfileSuccess("");
      void loadCustomerProfile();
    }
    }, 0);
    return () => window.clearTimeout(initial);
  }, [currentSection, loadCustomerProfile]);

  const saveCustomerProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileError("");
    setProfileSuccess("");

    try {
      const response = await customerApi.updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
      });

      setCustomerProfile(response.data);
      setProfileForm({
        name: response.data.name ?? "",
        phone: response.data.phone ?? "",
      });
      localStorage.setItem("name", response.data.name);
      localStorage.setItem("email", response.data.email);
      setProfileEditing(false);
      setProfileSuccess("Your profile has been updated successfully.");
    } catch (error: unknown) {
      console.error("Failed to update customer profile:", error);
      setProfileError(
        apiError(error) ||
          "Could not update your profile. Please check your details and try again.",
      );
    } finally {
      setProfileSaving(false);
    }
  };

  return { customerProfile, profileLoading, profileEditing, profileSaving, profileError, profileSuccess, profileForm, setProfileForm, setProfileError, setProfileSuccess, setProfileEditing, loadCustomerProfile, saveCustomerProfile };
}
