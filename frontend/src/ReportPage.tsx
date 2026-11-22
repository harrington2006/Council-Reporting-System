export default function Reporting() {
  return (
    <div className="report-page">
      <form className="report-form">
        <h1 className="report-title">Submit a Report</h1>

        <div className="form-field">
          <label htmlFor="street-name">Street Name</label>
          <input id="street-name" type="text" />
        </div>

        <div className="form-field">
          <label htmlFor="postcode">Postcode</label>
          <input id="postcode" type="text" />
        </div>

        <div className="form-field">
          <label htmlFor="category">Category</label>
          <select id="category" defaultValue="">
            <option value="" disabled>
              Select a category
            </option>
            <option value="pothole">Pothole / Road Damage</option>
            <option value="lighting">Street Lighting</option>
            <option value="litter">Litter / Fly-tipping</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="description">Description</label>
          <textarea id="description" rows={4} />
        </div>

        <div className="form-field">
          <label htmlFor="file-upload" className="upload-label">Upload Files</label>
          <input id="file-upload" type="file" multiple />
        </div>

        <button type="submit" className="submit-btn">Submit</button>
      </form>
    </div>
  );
}