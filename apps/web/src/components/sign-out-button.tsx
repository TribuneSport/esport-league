"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  async function handleClick() {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/");
          router.refresh();
        },
      },
    });
  }

  return (
    <button
      onClick={handleClick}
      className="rounded-md border border-blue-500/40 px-3 py-1 text-sm text-blue-200 hover:bg-blue-500/10"
    >
      Se déconnecter
    </button>
  );
}