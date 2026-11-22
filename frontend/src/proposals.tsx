import { useState, type FormEvent } from "react";
import { submitProposal } from "./submitProposal";

export default function Proposals() {
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const field = (name: string) => String(data.get(name) ?? "");

        setSubmitting(true);
        setMessage("");
        setError("");
        try {
            await submitProposal({
                title: field("title"),
                category: field("category"),
                location: field("location"),
                summary: field("summary"),
                description: field("description"),
                affected_who: field("affected_who"),
            });
            form.reset();
            setMessage("Thank you, your proposal has been submitted.");
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setSubmitting(false);
        }
    }

    return(
        <section className="proposal-section">
        <header className="proposal-header">
            <h1 className="proposal-title">Submit a Proposal</h1>
            <p className="proposal-subtitle">
            Tell us how to improve the council for your benefit.
            </p>
        </header>

        <form className="proposal-form" onSubmit={handleSubmit}>
            <fieldset className="form-fieldset">
            <legend className="fieldset-legend">Proposal Overview</legend>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-title">Proposal Title</label>
                <input
                className="form-input"
                type="text"
                id="proposal-title"
                name="title"
                placeholder="e.g., Add more bike lanes along High Street"
                required
                />
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-category">Category</label>
                <select className="form-select" id="proposal-category" name="category" defaultValue="" required>
                <option value="" disabled>Select a category</option>
                <option value="parks-green-spaces">Parks &amp; Green Spaces</option>
                <option value="transport-roads">Transport, Roads &amp; Cycling</option>
                <option value="community-events">Community &amp; Cultural Events</option>
                <option value="environment-recycling">Environment &amp; Recycling</option>
                <option value="safety-lighting">Public Safety &amp; Street Lighting</option>
                <option value="local-economy">Local Business &amp; High Street</option>
                <option value="other">Other</option>
                </select>
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-location">Location or Area Affected</label>
                <input
                className="form-input"
                type="text"
                id="proposal-location"
                name="location"
                placeholder="e.g., Castle Park, Town Centre, or whole town"
                required
                />
            </div>
            </fieldset>

            <fieldset className="form-fieldset">
            <legend className="fieldset-legend">Details &amp; Community Impact</legend>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-summary">Short Summary</label>
                <textarea
                className="form-textarea"
                id="proposal-summary"
                name="summary"
                rows={2}
                placeholder="Briefly summarise your idea in 1–2 sentences"
                required
                />
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-details">Detailed Description</label>
                <textarea
                className="form-textarea"
                id="proposal-details"
                name="description"
                rows={6}
                placeholder="Explain what the issue or opportunity is, what changes you are proposing, and how it would work..."
                required
                />
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-benefits">Who Will Benefit &amp; Expected Impact</label>
                <textarea
                className="form-textarea"
                id="proposal-benefits"
                name="affected_who"
                rows={3}
                placeholder="Describe how residents, businesses, or visitors will benefit from this proposal"
                required
                />
            </div>
            </fieldset>

            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}

            <div className="form-actions">
            <button className="btn btn-secondary" type="reset" disabled={submitting}>Clear Form</button>
            <button className="btn btn-primary" type="submit" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Proposal"}
            </button>
            </div>
        </form>
        </section>
    )
}