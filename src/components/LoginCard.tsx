"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import MicrosoftLogo from "@/components/MicrosoftLogo";

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: "Tu cuenta no tiene acceso a este portal. Contacta al administrador si crees que es un error.",
  OAuthSignin: "No pudimos iniciar el proceso de acceso con Microsoft 365. Inténtalo de nuevo.",
  OAuthCallback: "Ocurrió un problema al validar tu identidad con Microsoft 365. Inténtalo de nuevo.",
  default: "No pudimos iniciar sesión. Inténtalo de nuevo en unos segundos.",
};

export default function LoginCard() {
  const [isLoadingMs, setIsLoadingMs] = useState(false);
  const [isLoadingCredentials, setIsLoadingCredentials] = useState(false);
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [credentialsError, setCredentialsError] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("error");
  const correoNoAutorizado = searchParams.get("correo");
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const handleSignInMicrosoft = async () => {
    setIsLoadingMs(true);
    await signIn("azure-ad", { callbackUrl });
  };

  const handleSignInCredentials = async (e: FormEvent) => {
    e.preventDefault();
    setCredentialsError(null);

    if (!correo.trim() || !password.trim()) {
      setCredentialsError("Debes ingresar tu correo y tu contraseña.");
      return;
    }

    setIsLoadingCredentials(true);
    try {
      const result = await signIn("credentials", {
        correo: correo.trim(),
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setCredentialsError("Correo o contraseña incorrectos.");
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setCredentialsError("No pudimos iniciar sesión. Inténtalo de nuevo en unos segundos.");
    } finally {
      setIsLoadingCredentials(false);
    }
  };

  const oauthErrorMessage = errorCode ? errorCode === "NotAuthorized" ? `El usuario ${correoNoAutorizado ?? ""} no se encuentra autorizado.` : ERROR_MESSAGES[errorCode] ?? ERROR_MESSAGES.default : null;

  return (
    <div className="w-full max-w-md rounded-xl2 border border-neutral-200 bg-brand-white p-8 shadow-card sm:p-10">
      <div className="mb-8">
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          Ingresa con tu cuenta corporativa de Microsoft 365 o con tu correo y
          contraseña para acceder al panel
        </p>
      </div>

      <form onSubmit={handleSignInCredentials} className="space-y-4" noValidate>
        {credentialsError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-brand-red/30 bg-brand-red-soft px-4 py-3 text-sm text-brand-red-dark"
          >
            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-red" />
            <span>{credentialsError}</span>
          </div>
        )}

        <div>
          <label htmlFor="correo" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Correo corporativo
          </label>
          <input
            id="correo"
            type="email"
            autoComplete="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-4 py-2.5 text-sm text-neutral-900 outline-none focus:border-clinical-700 focus:ring-1 focus:ring-clinical-700"
            placeholder="nombre@empresa.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-4 py-2.5 text-sm text-neutral-900 outline-none focus:border-clinical-700 focus:ring-1 focus:ring-clinical-700"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={isLoadingCredentials}
          className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#000b2c] px-5 py-3 text-sm font-semibold text-brand-white shadow-sm transition hover:bg-clinical-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoadingCredentials && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          {isLoadingCredentials ? "Iniciando sesión…" : "Iniciar sesión"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-neutral-200" />
          <span className="text-xs uppercase tracking-wide text-neutral-400">o</span>
          <span className="h-px flex-1 bg-neutral-200" />
        </div>


      {oauthErrorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2 rounded-lg border border-brand-red/30 bg-brand-red-soft px-4 py-3 text-sm text-brand-red-dark"
        >
          <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-red" />
          <span>{oauthErrorMessage}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleSignInMicrosoft}
        disabled={isLoadingMs}
        className="flex w-full items-center justify-center gap-3 rounded-lg border border-neutral-300 bg-brand-white px-5 py-3 text-sm font-semibold text-neutral-900 shadow-sm transition hover:bg-neutral-50 hover:border-neutral-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoadingMs ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-clinical-700" />
        ) : (
          <MicrosoftLogo />
        )}
        {isLoadingMs ? "Redirigiendo a Microsoft…" : "Iniciar sesión con Microsoft 365"}
      </button>

      <p className="mt-6 text-center text-xs leading-relaxed text-neutral-500">
        Este acceso es exclusivo para personal autorizado.
      </p>
    </div>
  );
}
