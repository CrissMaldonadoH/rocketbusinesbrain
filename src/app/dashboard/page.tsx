import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { listarUsuarios } from "../backend/login/usuarios.model";
import UserManagementModal from "@/components/UserManagementModal";
import { Usuario } from "@/types/types";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const firstName = (session?.user?.name ?? "").split(" ")[0];

  let usuariosIniciales: Usuario[] = [];
  let errorCargaUsuarios: string | null = null;
  try {
    usuariosIniciales = await listarUsuarios();
  } catch {
    errorCargaUsuarios = "No se pudo cargar la lista de usuarios.";
  }

  const cards = [
    {
      label: "Pacientes activos",
      value: "—",
      accent: "clinical" as const,
      hint: "Conecta tu fuente de datos",
    },
    {
      label: "Alertas pendientes",
      value: "—",
      accent: "red" as const,
      hint: "Sin integraciones configuradas",
    },
    {
      label: "Estudios procesados por IA",
      value: "—",
      accent: "vital" as const,
      hint: "Listo para tu primer flujo",
    },
  ];

  const accentClasses = {
    clinical: "bg-clinical-100 text-clinical-700",
    red: "bg-brand-red-soft text-brand-red-dark",
    vital: "bg-vital-100 text-vital-600",
  };

  return (
    <div>
       <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-clinical-900">
            {firstName ? `Hola, ${firstName}` : "Panel"}
          </h1>
        </div>
        <UserManagementModal usuariosIniciales={usuariosIniciales} />
      </div>

      {errorCargaUsuarios && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-brand-red/30 bg-brand-red-soft px-4 py-3 text-sm text-brand-red-dark"
        >
          {errorCargaUsuarios}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        
      </div>

      <div className="mt-8 rounded-xl2 border border-dashed border-neutral-300 bg-brand-white p-8 text-center">
        
      </div>
    </div>
  );
}
