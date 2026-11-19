export default function Reporting() {
  return (
    <div>
      <form>
        <h1>Submit a Report</h1>

        <div>
          <label htmlFor="street-name">Street Name</label>
          <input id="street-name" type="text" />
        </div>

        <div>
          <label htmlFor="postcode">Postcode</label>
          <input id="postcode" type="text" />
        </div>

        <div>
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

        <div>
          <label htmlFor="description">Description</label>
          <textarea id="description" rows={4} />
        </div>

        <div>
          <label htmlFor="file-upload">Upload Files</label>
          <input id="file-upload" type="file" multiple />
        </div>

        <button type="submit">Submit</button>
      </form>
    </div>
  );
}