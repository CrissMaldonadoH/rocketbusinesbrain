import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import LoginCard from "@/components/LoginCard";
import VitalsLine from "@/components/VitalsLine";
import Image from "next/image";

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen flex-col bg-brand-white lg:flex-row">
      {/* Brand panel */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#000b2c] px-8 py-5 text-brand-white sm:px-12 lg:w-1/2 lg:px-16 lg:py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-vital-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-brand-red/10 blur-3xl"
        />

        <div className="relative flex items-center gap-2">

          <Image
            src="/images/logo.png"
            alt="Logo"
            width={300}
            height={200}
          />

        </div>

        <div className="relative mt-16 max-w-md lg:mt-0">
          <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
            Convierte tus datos en decisiones inteligentes
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-clinical-100/80 sm:text-base">
            Analiza el rendimiento económico de tu empresa desde un único lugar. Ingresa la información clave de tu negocio y obtén un diagnóstico inteligente con recomendaciones accionables para fortalecer su desempeño.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-clinical-100/90">
            {[
              "Análisis automático de la situación financiera y operativa de tu empresa.",
              "Identificación de puntos críticos, riesgos y oportunidades de mejora.",
              "Recomendaciones estratégicas basadas en los datos que proporcionas.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vital-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-16 lg:mt-0">
          <VitalsLine className="h-16 w-full max-w-md opacity-90" />
        </div>
      </section>

      {/* Login panel */}
      <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10 lg:px-16">
        <Suspense fallback={null}>
          <LoginCard />
        </Suspense>
      </section>
    </main>
  );
}
