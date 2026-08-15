import { getSession, getCurrentStaff } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { processDueReminders } from "@/lib/reminders";
import Sidebar from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // TEMP: login disabled for the local demo — use the owner account when there's no session.
  const session = await getSession();
  let staff = session ? await getCurrentStaff() : null;
  if (!staff) {
    staff = await prisma.staff.findFirst({ where: { role: "OWNER" } });
  }
  const salon = await prisma.salon.findFirst();
  const staffName = staff?.name ?? "Demo Owner";
  const staffRole = staff?.role ?? "OWNER";

  // Fire any due reminders while the app is being used (idempotent).
  processDueReminders().catch((err) => console.error("Reminder processing failed:", err));

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        salonName={salon?.name ?? "My Salon"}
        staffName={staffName}
        staffRole={staffRole}
      />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
