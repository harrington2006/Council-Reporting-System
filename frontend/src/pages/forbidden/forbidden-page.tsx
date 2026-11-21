import { Link } from "react-router";

export default function ForbiddenPage() {
  return (
    <div>
      <h1>You do not have permission to view this page</h1>
      <Link to="/issues">Back to issues</Link>
    </div>
  );
}
