import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-xs text-slate-400">
          Loading Admin Database Manager...
        </div>
      }
    >
      <AdminDashboardClient />
    </Suspense>
  );
}
