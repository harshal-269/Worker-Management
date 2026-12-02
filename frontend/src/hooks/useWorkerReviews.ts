import { useEffect, useState } from "react";
import type { Review } from "../types/shared";
import { workerApi } from "../api/services/workerApi";

export function useWorkerReviews(workerId: number | undefined, activeSection: string) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  useEffect(() => {
    if (!workerId || activeSection !== "reviews") return;

    let cancelled = false;

    const loadReviews = async () => {
      setReviewsLoading(true);
      setReviewsError("");
      try {
        const [reviewsResponse, ratingResponse, countResponse] = await Promise.all([
          workerApi.getReviews(workerId),
          workerApi.getRating(workerId),
          workerApi.getReviewCount(workerId),
        ]);

        if (cancelled) return;

        setReviews(reviewsResponse.data ?? []);
        setAverageRating(Number(ratingResponse.data?.averageRating ?? 0));
        setReviewCount(Number(countResponse.data?.reviewCount ?? 0));
      } catch (error) {
        console.error("Unable to load customer reviews:", error);
        if (!cancelled) {
          setReviewsError("Unable to load customer reviews. Please refresh and try again.");
        }
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    };

    void loadReviews();

    return () => {
      cancelled = true;
    };
  }, [workerId, activeSection]);

  return { reviews, reviewsLoading, reviewsError, averageRating, reviewCount };
}
