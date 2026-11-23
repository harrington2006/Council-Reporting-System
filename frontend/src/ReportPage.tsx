import { useState, type FormEvent } from "react";

type CreatedIssue = {
  issue_id: number;
  status: string;
};

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

export default function Reporting() {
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
      event.currentTarget.reset();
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
    <div className="report-page">
      <form className="report-form" onSubmit={handleSubmit}>
        <h1 className="report-title">Report an issue</h1>
        <p>Tell us what is happening so the council can investigate.</p>

        <div className="form-field">
          <label htmlFor="category">Category *</label>
          <select
            id="category"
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

        <fieldset className="report-location">
          <legend>Location *</legend>
          <div className="form-field">
            <label htmlFor="street-name">Street name</label>
            <input
              id="street-name"
              value={streetName}
              onChange={(e) => setStreetName(e.target.value)}
              autoComplete="street-address"
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="postcode">Postcode</label>
            <input
              id="postcode"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              autoComplete="postal-code"
              required
            />
          </div>
        </fieldset>

        <div className="form-field">
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            required
            placeholder="Describe the issue and where it is..."
          />
        </div>

        <div className="form-field">
          <label htmlFor="desired-outcome">Desired outcome *</label>
          <textarea
            id="desired-outcome"
            rows={3}
            value={desiredOutcome}
            onChange={(e) => setDesiredOutcome(e.target.value)}
            maxLength={1000}
            required
            placeholder="What would you like the council to do?"
          />
        </div>

        <div className="form-field">
          <label htmlFor="file-upload" className="upload-label">
            Add a photo (optional)
          </label>
          <input
            id="file-upload"
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            onChange={(e) => handlePhotoChange(e.target.files?.[0])}
          />
          <small>JPG or PNG, maximum 5 MB. One photo per report.</small>
          {photo && <small>Selected: {photo.name}</small>}
        </div>

        {error && <p className="report-error" role="alert">{error}</p>}
        {createdIssue && (
          <p className="report-success" role="status">
            Report submitted successfully. Your reference number is #{createdIssue.issue_id}.
          </p>
        )}

        <button type="submit" className="submit-btn" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit report"}
        </button>
      </form>
    </div>
  );
}
