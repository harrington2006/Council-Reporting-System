export default function Proposals() {
    return(
        <section className="proposal-section">
        <header className="proposal-header">
            <h1 className="proposal-title">Submit a Proposal</h1>
            <p className="proposal-subtitle">
            Tell us how to improve the council for your benefit.
            </p>
        </header>

        <form className="proposal-form">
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
                name="details"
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
                name="benefits"
                rows={3}
                placeholder="Describe how residents, businesses, or visitors will benefit from this proposal"
                required
                />
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-budget">Estimated Cost / Scale (Optional)</label>
                <select className="form-select" id="proposal-budget" name="estimatedCost" defaultValue="unsure">
                <option value="unsure">Not sure</option>
                <option value="low">Low cost (under £5,000)</option>
                <option value="medium">Medium cost (£5,000 – £25,000)</option>
                <option value="high">Major project (over £25,000)</option>
                </select>
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="proposal-attachment">Supporting Photos or Documents (Optional)</label>
                <input
                className="form-file-input"
                type="file"
                id="proposal-attachment"
                name="attachment"
                accept="image/*,.pdf,.doc,.docx"
                />
            </div>
            </fieldset>

            <fieldset className="form-fieldset">
            <legend className="fieldset-legend">Your Details</legend>

            <div className="form-group">
                <label className="form-label" htmlFor="submitter-name">Full Name</label>
                <input
                className="form-input"
                type="text"
                id="submitter-name"
                name="submitterName"
                required
                />
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="submitter-email">Email Address</label>
                <input
                className="form-input"
                type="email"
                id="submitter-email"
                name="submitterEmail"
                required
                />
            </div>

            <div className="form-group">
                <label className="form-label" htmlFor="submitter-postcode">Postcode</label>
                <input
                className="form-input"
                type="text"
                id="submitter-postcode"
                name="postcode"
                placeholder="e.g., CO1 1AA"
                />
            </div>

            <div className="form-group form-group-checkbox">
                <input
                className="form-checkbox"
                type="checkbox"
                id="public-display-consent"
                name="publicConsent"
                />
                <label className="form-checkbox-label" htmlFor="public-display-consent">
                I agree for this proposal (excluding my email and postcode) to be published on the public proposals board.
                </label>
            </div>
            </fieldset>

            <div className="form-actions">
            <button className="btn btn-secondary" type="reset">Clear Form</button>
            <button className="btn btn-primary" type="submit">Submit Proposal</button>
            </div>
        </form>
        </section>
    )
}