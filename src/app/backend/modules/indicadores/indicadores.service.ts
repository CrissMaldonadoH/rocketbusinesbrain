import { Formulario as FormularioPrisma, Prisma, ResultadoHistorico } from "@prisma/client";
import { prisma } from "@/app/backend/db/prisma";
import { calcularKpis, DatosFormulario } from "./kpis";
import { calcularScoring } from "./scoring";
import { evaluarAlertas } from "./alertas";

const CAMPOS_CAPA1_REQUERIDOS = [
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

/** Convierte el registro de Prisma (campos nullable) al tipo estricto que
 * espera el motor de cálculo. Solo debe llamarse sobre formularios ENVIADO,
 * donde enviarFormulario() ya garantizó que capa 1 está completa. */
function mapearACapa1(formulario: FormularioPrisma): DatosFormulario {
  const faltantes = CAMPOS_CAPA1_REQUERIDOS.filter(
    (campo) => formulario[campo] === null || formulario[campo] === undefined,
  );
  if (faltantes.length > 0) {
    throw new Error(
      `No se puede calcular el score: faltan campos de capa 1 (${faltantes.join(", ")}). ` +
        `El formulario debe estar ENVIADO antes de calcular indicadores.`,
    );
  }
  return formulario as unknown as DatosFormulario;
}

// JSON no admite Infinity (runway sin costos mensuales) — se topa a un valor
// grande para persistirlo sin perder el significado de "runway muy alto".
const RUNWAY_INFINITO_DISPLAY = 999;

function sanearParaJson<T>(valor: T): T {
  return JSON.parse(
    JSON.stringify(valor, (_key, v) => (v === Infinity ? RUNWAY_INFINITO_DISPLAY : v)),
  );
}

export async function calcularYGuardarResultado(
  formulario: FormularioPrisma,
): Promise<ResultadoHistorico> {
  const datos = mapearACapa1(formulario);
  const kpis = calcularKpis(datos);
  const scoring = calcularScoring(kpis);
  const alertas = evaluarAlertas(kpis);

  const indicadores = sanearParaJson({ kpis, scoring, alertas });

  return prisma.resultadoHistorico.create({
    data: {
      empresaId: formulario.empresaId,
      scoreGeneral: scoring.scoreFinal,
      // sanearParaJson() ya deja el valor como JSON plano en runtime; el cast
      // es solo porque los tipos nominales de Kpis/ResultadoScoring no
      // satisfacen el índice estructural que exige Prisma.InputJsonValue.
      indicadores: indicadores as unknown as Prisma.InputJsonValue,
    },
  });
}

/** Histórico completo de resultados de una empresa, más reciente primero. */
export function listarResultados(empresaId: string): Promise<ResultadoHistorico[]> {
  return prisma.resultadoHistorico.findMany({
    where: { empresaId },
    orderBy: { generadoEn: "desc" },
  });
}

/** Último resultado calculado para una empresa (para el dashboard). */
export function obtenerUltimoResultado(empresaId: string): Promise<ResultadoHistorico | null> {
  return prisma.resultadoHistorico.findFirst({
    where: { empresaId },
    orderBy: { generadoEn: "desc" },
  });
}
