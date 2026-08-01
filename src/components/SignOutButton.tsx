"use client";

import { signOut } from "next-auth/react";

export default function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/" })}
      className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-brand-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:border-brand-red/40 hover:text-brand-red-dark"
    >
      Cerrar sesión
    </button>
  );
}
