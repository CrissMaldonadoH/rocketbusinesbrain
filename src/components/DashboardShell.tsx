"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SignOutButton from "@/components/SignOutButton";
import Image from "next/image";

interface Props {
  children: React.ReactNode;
  displayName: string;
  email?: string | null;
  initials: string;
}

const menu = [
  {
    label: "Dashboard",
    href: "/dashboard",
  },
  {
    label: "Registrar datos",
    href: "/dashboard/formulario",
  },
  {
    label: "Reportes",
    href: "/dashboard/reportes",
  },
];

export default function DashboardShell({
  children,
  displayName,
  email,
  initials,
}: Props) {
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-neutral-50">

      {/* Overlay móvil */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          bg-white border-r border-neutral-200
          transition-all duration-300

          lg:static lg:translate-x-0

          ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }

          ${
            collapsed
              ? "lg:w-20"
              : "lg:w-64"
          }

          w-64
        `}
      >
        <div className="flex h-16 items-center justify-between border-b px-4 bg-[#000b2c]">

          {!collapsed && (
            <Image
              src="/images/logo.png"
              alt="Logo"
              width={120}
              height={75}
            />
          )}

          <div className="flex items-center gap-2">

            <button
              className="hidden rounded-lg p-2 hover:bg-neutral-100 lg:block text-white font-bold text-xl"
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                ">"
              ) : (
                "<"
              )}
            </button>

            <button
              className="rounded-lg p-2 hover:bg-neutral-100 lg:hidden"
              onClick={() => setMobileOpen(false)}
            >
              "X"
            </button>

          </div>
        </div>

        <nav className="space-y-1 p-3">
          {menu.map((item) => {
            
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`
                  flex items-center gap-3 rounded-lg px-3 py-3 transition

                  ${
                    active
                      ? "bg-vital-100 text-vital-700"
                      : "text-neutral-700 hover:bg-neutral-100"
                  }
                `}
              >
                {!collapsed && (
                  <span>{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Contenido */}
      <div className="flex flex-1 flex-col">

        <header className="sticky top-0 z-20 border-b bg-white">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">

            <div className="flex items-center gap-3">

              {/* Botón hamburguesa */}
              <button
                className="rounded-lg p-2 hover:bg-neutral-100 lg:hidden"
                onClick={() => setMobileOpen(true)}
              >
                "Menu"
              </button>

            </div>

            <div className="flex items-center gap-3">

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-vital-100 font-semibold text-vital-700">
                {initials}
              </div>

              <div className="hidden md:block">
                <p className="text-sm font-semibold">
                  {displayName}
                </p>

                <p className="text-xs text-neutral-500">
                  {email}
                </p>
              </div>

              <SignOutButton />

            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>

      </div>
    </div>
  );
}