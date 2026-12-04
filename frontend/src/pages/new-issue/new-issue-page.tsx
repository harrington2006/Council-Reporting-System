import { useState, type FormEvent } from "react";
import { authHeaders } from "@/auth/auth-api";

type CreatedIssue = {
  issue_id: number;
  status: string;
};

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

export default function NewIssuePage() {
  const [category, setCategory] = useState("");
  const [streetName, setStreetName] = useState("");
  const [postcode, setPostcode] = useState("");
  const [description, setDescription] = useState("");
  const [desiredOutcome, setDesiredOutcome] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdIssue, setCreatedIssue] = useState<CreatedIssue | null>(null);

  function handlePhotoChange(file: File | undefined) {
    setError("");
    if (!file) {
      setPhoto(null);
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Please choose a JPG or PNG image.");
      setPhoto(null);
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setError("The photo must be 5 MB or smaller.");
      setPhoto(null);
      return;
    }
    setPhoto(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setCreatedIssue(null);
    setSubmitting(true);

    const formData = new FormData();
    formData.append("category", category);
    formData.append("street_name", streetName.trim());
    formData.append("postcode", postcode.trim());
    formData.append("description", description.trim());
    formData.append("desired_outcome", desiredOutcome.trim());
    if (photo) formData.append("photo", photo);

    try {
      const response = await fetch("/api/issues/", {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof result.detail === "string"
            ? result.detail
            : "We could not submit your report. Please check the form and try again.",
        );
      }

      setCreatedIssue({ issue_id: result.issue_id, status: result.status });
      setCategory("");
      setStreetName("");
      setPostcode("");
      setDescription("");
      setDesiredOutcome("");
      setPhoto(null);
      form.reset();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "An unexpected error occurred. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex justify-center px-4 py-6">
      <form
        className="flex w-full max-w-120 flex-col gap-3.5 rounded-md border border-neutral-300 bg-white p-6"
        onSubmit={handleSubmit}
      >
        <h1 className="text-2xl">Report an issue</h1>
        <p>Tell us what is happening so the council can investigate.</p>

        <div className="flex flex-col gap-1">
          <label htmlFor="category">Category *</label>
          <select
            id="category"
            className="rounded border border-neutral-400 bg-white p-2"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="" disabled>Select a category</option>
            <option value="pothole">Pothole / Road Damage</option>
            <option value="lighting">Street Lighting</option>
            <option value="litter">Litter / Fly-tipping</option>
            <option value="other">Other</option>
          </select>
        </div>

        <fieldset>
          <legend>Location *</legend>
          <div className="flex flex-col gap-1">
            <label htmlFor="street-name">Street name</label>
            <input
              id="street-name"
              className="rounded border border-neutral-400 bg-white p-2"
              value={streetName}
              onChange={(e) => setStreetName(e.target.value)}
              autoComplete="street-address"
              required
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="postcode">Postcode</label>
            <input
              id="postcode"
              className="rounded border border-neutral-400 bg-white p-2"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              autoComplete="postal-code"
              required
            />
          </div>
        </fieldset>

        <div className="flex flex-col gap-1">
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            className="resize-y rounded border border-neutral-400 bg-white p-2"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            required
            placeholder="Describe the issue and where it is..."
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="desired-outcome">Desired outcome *</label>
          <textarea
            id="desired-outcome"
            className="resize-y rounded border border-neutral-400 bg-white p-2"
            rows={3}
            value={desiredOutcome}
            onChange={(e) => setDesiredOutcome(e.target.value)}
            maxLength={1000}
            required
            placeholder="What would you like the council to do?"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="file-upload"
            className="inline-block w-fit cursor-pointer rounded border border-neutral-800 bg-neutral-100 px-3.5 py-2 font-medium text-neutral-800"
          >
            Add a photo (optional)
          </label>
          <input
            id="file-upload"
            className="rounded border border-neutral-400 bg-white p-2"
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            onChange={(e) => handlePhotoChange(e.target.files?.[0])}
          />
          <small>JPG or PNG, maximum 5 MB. One photo per report.</small>
          {photo && <small>Selected: {photo.name}</small>}
        </div>

        {error && <p role="alert">{error}</p>}
        {createdIssue && (
          <p role="status">
            Report submitted successfully. Your reference number is #{createdIssue.issue_id}.
          </p>
        )}

        <button
          type="submit"
          className="mt-2 cursor-pointer rounded bg-neutral-800 px-4 py-2.5 text-white"
          disabled={submitting}
        >
          {submitting ? "Submitting..." : "Submit report"}
        </button>
      </form>
    </div>
  );
}
