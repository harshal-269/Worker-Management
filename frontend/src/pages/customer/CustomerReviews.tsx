import {
  Star,
  MessageSquare,
  Sparkles,
  CalendarDays,
  Quote,
  Heart,
} from "lucide-react";
import type { Review } from "../CustomerDashboard";
import "./CustomerReviews.css";

type Props = {
  myReviews: Review[];
  reviewsError: string;
  reviewsLoading: boolean;
};

export default function CustomerReviews({
  myReviews,
  reviewsError,
  reviewsLoading,
}: Props) {
  const averageRating = myReviews.length
    ? (
        myReviews.reduce((total, review) => total + review.rating, 0) /
        myReviews.length
      ).toFixed(1)
    : "0.0";

  return (
    <main className="lw-customer-reviews">
      <section className="lwr-hero" aria-labelledby="lwr-title">
        <div className="lwr-hero-copy">
          <span className="lwr-eyebrow"><Heart size={14} /> Your experience matters</span>
          <h1 id="lwr-title">My Reviews</h1>
          <p>Your feedback helps service professionals grow and helps other customers make better decisions.</p>
        </div>
        <div className="lwr-average" aria-label={`Average rating ${averageRating} out of 5`}>
          <span className="lwr-average-icon"><Star size={23} fill="currentColor" /></span>
          <span><small>Average rating</small><strong>{averageRating}<em>/ 5</em></strong></span>
        </div>
        <div className="lwr-hero-footer"><MessageSquare size={16} /> You've shared <strong>{myReviews.length}</strong> {myReviews.length === 1 ? "review" : "reviews"}</div>
      </section>

      <section className="lwr-history" aria-labelledby="lwr-history-title">
        <div className="lwr-section-heading">
          <div>
            <h2 id="lwr-history-title">Your feedback history</h2>
            <p>All the reviews you've submitted for completed services.</p>
          </div>
          <span className="lwr-count">{myReviews.length} {myReviews.length === 1 ? "review" : "reviews"}</span>
        </div>

        {reviewsError && <div className="lwr-error" role="alert"><MessageSquare size={18} /><p>{reviewsError}</p></div>}

        {reviewsLoading ? (
          <div className="lwr-grid" aria-label="Loading reviews">
            {[1, 2, 3, 4].map((item) => <div className="lwr-skeleton" key={item}><span /><div><i /><i /></div><b /><p /><p /></div>)}
          </div>
        ) : myReviews.length === 0 ? (
          <div className="lwr-empty">
            <span className="lwr-empty-icon"><Star size={28} /></span>
            <h3>No reviews yet</h3>
            <p>Once a booking is completed, you can share your experience and leave a review from the My Orders section.</p>
            <span className="lwr-empty-note"><Sparkles size={14} /> Your feedback makes a difference</span>
          </div>
        ) : (
          <div className="lwr-grid">
            {myReviews.map((review) => (
              <article className="lwr-card" key={review.id}>
                <div className="lwr-card-top">
                  <div className="lwr-worker">
                    <span className="lwr-avatar">{(review.workerName || `W${review.workerId}`).charAt(0).toUpperCase()}</span>
                    <span className="lwr-worker-copy"><strong>{review.workerName || `Worker #${review.workerId}`}</strong><small>Booking #{review.bookingId}</small></span>
                  </div>
                  <span className="lwr-score">{review.rating}/5</span>
                </div>
                <div className="lwr-rating" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => <Star key={index} size={17} fill={index < review.rating ? "currentColor" : "none"} className={index < review.rating ? "is-filled" : "is-empty"} />)}
                  <span>{review.rating === 5 ? "Excellent" : review.rating === 4 ? "Very good" : review.rating === 3 ? "Good" : review.rating === 2 ? "Fair" : "Needs improvement"}</span>
                </div>
                <div className="lwr-comment"><Quote size={19} /><p>{review.comment || "No written comment."}</p></div>
                <footer className="lwr-card-date"><CalendarDays size={14} />{new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</footer>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
