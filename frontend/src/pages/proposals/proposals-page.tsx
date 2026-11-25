import { useState, type FormEvent } from "react";
import { submitProposal } from "@/actions/proposals";

export default function ProposalsPage() {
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
        <section className="flex flex-col items-center px-4 py-6">
        <header className="mb-4.5 w-full max-w-160">
            <h1 className="mb-1.5 text-2xl text-slate-900">Submit a Proposal</h1>
            <p className="leading-normal text-slate-500">
            Tell us how to improve the council for your benefit.
            </p>
        </header>

        <form className="flex w-full max-w-160 flex-col gap-3.5" onSubmit={handleSubmit}>
            <fieldset className="flex min-w-0 flex-col gap-3.5 rounded-md border border-neutral-300 bg-white p-4 sm:p-5">
            <legend className="px-1.5 font-semibold text-slate-900">Proposal Overview</legend>

            <div className="flex flex-col gap-1">
                <label className="font-medium text-slate-700" htmlFor="proposal-title">Proposal Title</label>
                <input
                className="w-full rounded border border-neutral-400 bg-white p-2 text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-slate-400"
                type="text"
                id="proposal-title"
                name="title"
                placeholder="e.g., Add more bike lanes along High Street"
                required
                />
            </div>

            <div className="flex flex-col gap-1">
                <label className="font-medium text-slate-700" htmlFor="proposal-category">Category</label>
                <select
                className="w-full rounded border border-neutral-400 bg-white p-2 text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-slate-400"
                id="proposal-category"
                name="category"
                defaultValue=""
                required
                >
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

            <div className="flex flex-col gap-1">
                <label
                className="font-medium text-slate-700"
                htmlFor="proposal-location"
                >
                Location or Area Affected
                </label>
                <input
                className="w-full rounded border border-neutral-400 bg-white p-2 text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-slate-400"
                type="text"
                id="proposal-location"
                name="location"
                placeholder="e.g., Castle Park, Town Centre, or whole town"
                required
                />
            </div>
            </fieldset>

            <fieldset className="flex min-w-0 flex-col gap-3.5 rounded-md border border-neutral-300 bg-white p-4 sm:p-5">
            <legend className="px-1.5 font-semibold text-slate-900">Details &amp; Community Impact</legend>

            <div className="flex flex-col gap-1">
                <label className="font-medium text-slate-700" htmlFor="proposal-summary">Short Summary</label>
                <textarea
                className="w-full resize-y rounded border border-neutral-400 bg-white p-2 text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-slate-400"
                id="proposal-summary"
                name="summary"
                rows={2}
                placeholder="Briefly summarise your idea in 1–2 sentences"
                required
                />
            </div>

            <div className="flex flex-col gap-1">
                <label className="font-medium text-slate-700" htmlFor="proposal-details">Detailed Description</label>
                <textarea
                className="w-full resize-y rounded border border-neutral-400 bg-white p-2 text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-slate-400"
                id="proposal-details"
                name="description"
                rows={6}
                placeholder="Explain what the issue or opportunity is, what changes you are proposing, and how it would work..."
                required
                />
            </div>

            <div className="flex flex-col gap-1">
                <label
                className="font-medium text-slate-700"
                htmlFor="proposal-benefits"
                >
                Who Will Benefit &amp; Expected Impact
                </label>
                <textarea
                className="w-full resize-y rounded border border-neutral-400 bg-white p-2 text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-slate-400"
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

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:flex-wrap sm:justify-end">
            <button
            className="w-full cursor-pointer rounded border border-slate-300 bg-neutral-100 px-4 py-2.5 font-medium text-neutral-800 transition-colors hover:bg-slate-200 sm:w-auto"
            type="reset"
            disabled={submitting}
            >
            Clear Form
            </button>
            <button
            className="w-full cursor-pointer rounded border border-transparent bg-neutral-800 px-4 py-2.5 font-medium text-white transition-colors hover:bg-slate-900 sm:w-auto"
            type="submit"
            disabled={submitting}
            >
                {submitting ? "Submitting…" : "Submit Proposal"}
            </button>
            </div>
        </form>
        </section>
    )
}