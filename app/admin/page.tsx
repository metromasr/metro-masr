import type { Metadata } from "next";
import Chrome from "@/components/Chrome";
import AdminApp from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "لوحة التحكم | مترو مصر",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Chrome>
      <AdminApp />
    </Chrome>
  );
}
