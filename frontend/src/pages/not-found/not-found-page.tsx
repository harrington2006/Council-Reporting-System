import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <div>
      <h1>Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/issues">Back to issues</Link>
    </div>
  );
}
