import { Outlet } from "react-router";
import Navbar from "@/layout/navbar";

export default function AppLayout() {
  return (
    <div>
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
