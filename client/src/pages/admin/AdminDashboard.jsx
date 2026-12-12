import { Link } from "react-router-dom";

export default function AdminDashboard() {
  return (
    <div>
      <h1>Admin area</h1>
      <ul>
        <li><Link to="/admin/pricing">Dynamic pricing</Link></li>
      </ul>
    </div>
  );
}