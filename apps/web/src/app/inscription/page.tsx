import { AuthForm } from "@/components/auth-form";

export default function InscriptionPage() {
  const discordEnabled = Boolean(process.env.DISCORD_CLIENT_ID);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[color:var(--el-bg)] p-6">
      <AuthForm mode="register" discordEnabled={discordEnabled} />
    </main>
  );
}