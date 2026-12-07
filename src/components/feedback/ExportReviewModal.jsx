"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { showError } from "../../utils/toast";
import { submitExportReview } from "../../utils/exportReview";

export default function ExportReviewModal({
  open,
  user,
  onClose,
  onSubmitted,
}) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState("");

  if (!open) return null;

  const displayRating = hoverRating || rating;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setFieldError("Pick a star rating.");
      return;
    }
    setFieldError("");
    setSubmitting(true);
    try {
      await submitExportReview({
        uid: user?.uid,
        email: user?.email,
        rating,
        comment,
      });
      onSubmitted?.();
    } catch (err) {
      showError(err?.message || "Could not save feedback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="modal-overlay fixed inset-0 z-[55] flex items-end justify-center overflow-y-auto bg-zinc-900/40 p-4 backdrop-blur-[2px] sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-review-title"
    >
      <motion.form
        initial={{ scale: 0.98, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.98, opacity: 0, y: 12 }}
        transition={{ duration: 0.15 }}
        className="modal-panel my-auto w-full max-w-md rounded-xl border border-zinc-200 bg-white p-4 shadow-xl sm:p-5"
        onClick={(ev) => ev.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2 id="export-review-title" className="text-base font-semibold text-zinc-900">
          Quick rate before export
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          How was tailoring? One-time — we won&apos;t ask again after you submit.
        </p>

        <motion.div
          className="mt-4 flex items-center justify-center gap-1"
          role="radiogroup"
          aria-label="Rating"
        >
          {[1, 2, 3, 4, 5].map((value) => {
            const filled = value <= displayRating;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                disabled={submitting}
                className="rounded-md p-1.5 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30 disabled:opacity-50"
                onMouseEnter={() => setHoverRating(value)}
                onMouseLeave={() => setHoverRating(0)}
                onFocus={() => setHoverRating(value)}
                onBlur={() => setHoverRating(0)}
                onClick={() => {
                  setRating(value);
                  setFieldError("");
                }}
              >
                <Star
                  className={`h-8 w-8 ${filled ? "fill-amber-400 text-amber-400" : "text-zinc-300"}`}
                  strokeWidth={1.5}
                  aria-hidden
                />
              </button>
            );
          })}
        </motion.div>
        {fieldError ? (
          <p className="mt-2 text-center text-xs text-red-600" role="alert">
            {fieldError}
          </p>
        ) : null}

        <label className="mt-4 block text-sm font-medium text-zinc-700" htmlFor="export-review-comment">
          What did you like or miss? <span className="font-normal text-zinc-400">(optional)</span>
        </label>
        <textarea
          id="export-review-comment"
          rows={3}
          maxLength={500}
          disabled={submitting}
          value={comment}
          onChange={(ev) => setComment(ev.target.value)}
          placeholder="e.g. loved the bullet tweaks"
          className="mt-1.5 w-full resize-none rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-zinc-50"
        />

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn btn-ghost flex-1"
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn btn-primary flex-1">
            {submitting ? "Saving…" : "Submit & export"}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}