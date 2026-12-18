"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Props = {
  mode: "login" | "register";
  discordEnabled: boolean;
};

export function AuthForm({ mode, discordEnabled }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = isRegister
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });

    setLoading(false);

    if (result.error) {
      setError(result.error.message ?? "Une erreur est survenue.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function handleDiscord() {
    await authClient.signIn.social({ provider: "discord", callbackURL: "/" });
  }

  const inputClass =
    "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";

  return (
    <div className="w-full max-w-md rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-6">
      <h1 className="text-2xl font-bold text-blue-400">
        {isRegister ? "Créer un compte" : "Connexion"}
      </h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {isRegister && (
          <div>
            <label className="mb-1 block text-sm text-gray-300">Pseudo</label>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm text-gray-300">E-mail</label>
          <input
            type="email"
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-300">
            Mot de passe
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              className={`${inputClass} pr-11`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete={isRegister ? "new-password" : "current-password"}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gray-400 hover:text-white"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {showPassword ? (
                  <>
                    <path d="M17.94 17.94A10.9 10.9 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.1 9.1 0 0 1 12 5c6.5 0 10 7 10 7a18.6 18.6 0 0 1-2.16 3.19" />
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </>
                ) : (
                  <>
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {isRegister && (
          <p className="text-xs text-gray-400">
            En créant un compte, tu confirmes avoir au moins 15 ans (ou l’accord d’un parent)
            et tu acceptes les{" "}
            <Link href="/cgu" className="text-blue-300 underline">
              conditions d’utilisation
            </Link>{" "}
            et la{" "}
            <Link href="/confidentialite" className="text-blue-300 underline">
              politique de confidentialité
            </Link>
            .
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-blue-500 px-4 py-2 font-semibold text-white hover:bg-blue-400 disabled:opacity-50"
        >
          {loading ? "Patiente..." : isRegister ? "S'inscrire" : "Se connecter"}
        </button>
      </form>

      {discordEnabled && (
        <button
          onClick={handleDiscord}
          className="mt-4 w-full rounded-md bg-[#5865F2] px-4 py-2 font-semibold text-white hover:opacity-90"
        >
          Continuer avec Discord
        </button>
      )}

      <p className="mt-6 text-sm text-gray-400">
        {isRegister ? (
          <>
            Déjà un compte ?{" "}
            <Link href="/connexion" className="text-blue-300 underline">
              Se connecter
            </Link>
          </>
        ) : (
          <>
            Pas encore de compte ?{" "}
            <Link href="/inscription" className="text-blue-300 underline">
              S'inscrire
            </Link>
          </>
        )}
      </p>
    </div>
  );
}