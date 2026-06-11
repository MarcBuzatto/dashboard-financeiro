import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BottomNav, Sidebar } from "@/components/layout/Navigation";
import { SignOutButton } from "@/components/layout/SignOutButton";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Sidebar signOut={<SignOutButton email={user.email} />} />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pb-8">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
