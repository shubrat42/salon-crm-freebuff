import LoginForm from "@/components/LoginForm";

export const metadata = { title: "Sign in — Salon CRM" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-rose-50 via-stone-100 to-amber-50 px-4">
      <LoginForm />
    </main>
  );
}
