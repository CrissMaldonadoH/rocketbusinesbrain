import { Formulario as FormularioPrisma, Prisma } from "@prisma/client";
import { prisma } from "@/app/backend/db/prisma";
import { Formulario, FormularioInput } from "@/types/types";
import { calcularYGuardarResultado } from "@/app/backend/modules/indicadores/indicadores.service";

export class FormularioNoEncontradoError extends Error {}
export class FormularioYaEnviadoError extends Error {}
export class FormularioIncompletoError extends Error {
  constructor(public readonly camposFaltantes: string[]) {
    super(`Faltan campos obligatorios de capa 1: ${camposFaltantes.join(", ")}`);
  }
}

// Campos de capa 1: obligatorios para pasar el formulario a ENVIADO.
// revenueMismoMesAnoAnterior queda fuera: es opcional con default 0 (ver README del módulo).
const CAMPOS_CAPA1 = [
  "revenueActual",
  "revenueMesAnterior",
  "revenueHace2Meses",
  "revenueHace3Meses",
  "revenueHace4Meses",
  "pctRevenueRecurrente",
  "costosTotales",
  "gastoMarketing",
  "clientesActivos",
  "clientesNuevos",
  "clientesPerdidos",
  "numeroVentas",
  "cashOnHand",
] as const;

// Normaliza cualquier fecha dentro del mes al primer día del mes en UTC,
// que es como se guarda `periodo` (evita duplicados por hora/zona horaria).
function normalizarPeriodo(periodo: string | Date): Date {
  const fecha = typeof periodo === "string" ? new Date(periodo) : periodo;
  if (Number.isNaN(fecha.getTime())) {
    throw new Error("Período inválido.");
  }
  return new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1));
}

function serializarFormulario(f: FormularioPrisma): Formulario {
  const { id, empresaId, periodo, estado, createdAt, updatedAt, enviadoEn, ...campos } = f;
  return {
    id,
    empresaId,
    periodo: periodo.toISOString(),
    estado,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    enviadoEn: enviadoEn ? enviadoEn.toISOString() : null,
    ...campos,
  } as Formulario;
}

export async function listarFormularios(empresaId: string): Promise<Formulario[]> {
  const formularios = await prisma.formulario.findMany({
    where: { empresaId },
    orderBy: { periodo: "desc" },
  });
  return formularios.map(serializarFormulario);
}

export async function obtenerFormulario(
  empresaId: string,
  periodo: string | Date,
): Promise<Formulario | null> {
  const formulario = await prisma.formulario.findUnique({
    where: { empresaId_periodo: { empresaId, periodo: normalizarPeriodo(periodo) } },
  });
  return formulario ? serializarFormulario(formulario) : null;
}

// Crea el formulario del mes si no existe, o actualiza el existente mientras
// siga en BORRADOR. Nunca marca el formulario como ENVIADO — eso lo hace
// enviarFormulario() explícitamente, tras validar capa 1.
export async function guardarBorrador(
  empresaId: string,
  periodo: string | Date,
  input: FormularioInput,
): Promise<Formulario> {
  const periodoNormalizado = normalizarPeriodo(periodo);

  const existente = await prisma.formulario.findUnique({
    where: { empresaId_periodo: { empresaId, periodo: periodoNormalizado } },
  });

  if (existente && existente.estado === "ENVIADO") {
    throw new FormularioYaEnviadoError(
      "Este período ya fue enviado y no se puede editar como borrador.",
    );
  }

  const campos = input as Omit<Prisma.FormularioUncheckedCreateInput, "empresaId" | "periodo">;

  const formulario = await prisma.formulario.upsert({
    where: { empresaId_periodo: { empresaId, periodo: periodoNormalizado } },
    create: { empresaId, periodo: periodoNormalizado, ...campos },
    update: campos,
  });

  return serializarFormulario(formulario);
}

export async function enviarFormulario(
  empresaId: string,
  periodo: string | Date,
): Promise<Formulario> {
  const periodoNormalizado = normalizarPeriodo(periodo);

  const existente = await prisma.formulario.findUnique({
    where: { empresaId_periodo: { empresaId, periodo: periodoNormalizado } },
  });

  if (!existente) {
    throw new FormularioNoEncontradoError(
      `No existe un formulario para el período ${periodoNormalizado.toISOString().slice(0, 7)}.`,
    );
  }

  if (existente.estado === "ENVIADO") {
    return serializarFormulario(existente);
  }

  const camposFaltantes = CAMPOS_CAPA1.filter(
    (campo) => existente[campo] === null || existente[campo] === undefined,
  );
  if (camposFaltantes.length > 0) {
    throw new FormularioIncompletoError(camposFaltantes);
  }

  const formulario = await prisma.formulario.update({
    where: { empresaId_periodo: { empresaId, periodo: periodoNormalizado } },
    data: { estado: "ENVIADO", enviadoEn: new Date() },
  });

  // Motor de indicadores: calcula el Business Health Score y las alertas del
  // mes y los deja en ResultadoHistorico. Si el cálculo falla, no revertimos
  // el envío del formulario (ya quedó guardado); solo se pierde el resultado
  // de ese mes, que se puede recalcular después.
  await calcularYGuardarResultado(formulario);

  return serializarFormulario(formulario);
}
