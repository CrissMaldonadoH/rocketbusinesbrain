import type { FormularioCapa1Input, FormularioOpcionalesInput } from "@/types/types";

export type DatosFormulario = FormularioCapa1Input & FormularioOpcionalesInput;

export type MetodoCrecimiento = "YoY" | "3M" | "MoM";

/** Un KPI que depende de un input opcional: `hayDato` indica si el dato fue
 * reportado. `valor` trae el KPI ya calculado con su default documentado
 * cuando no hay dato (ver comentarios en cada campo de Kpis). */
export interface KpiConDato {
  valor: number;
  hayDato: boolean;
}

export interface Kpis {
  beneficioNeto: number;
  margenOperativoPct: number;
  crecimientoPct: number;
  metodoCrecimiento: MetodoCrecimiento;
  pctRevenueRecurrente: number;
  cac: number | null;
  churnPct: number;
  ticketPromedio: number | null;
  ltv: number | null;
  /** null solo cuando CAC/LTV no se pueden calcular (ver comentarios abajo). */
  ltvCacRatio: number | null;
  /** Infinity si costosTotales = 0 (sin gasto, runway "infinito"). */
  runwayMeses: number;
  diasCartera: KpiConDato;
  ratioNominaRevenuePct: number | null;
  revenuePorEmpleado: number | null;
  coberturaDeuda: { sinDeuda: boolean; ratio: number | null };
  revenueComprometidoPct: KpiConDato;
  tasaConversionPct: KpiConDato;
  tasaRecompraPct: KpiConDato;
  npsSimplificado: KpiConDato;
  concentracionTop3Pct: KpiConDato;
}

function calcularCrecimiento(f: DatosFormulario): { crecimientoPct: number; metodo: MetodoCrecimiento } {
  // 1. YoY — si hay revenue del mismo mes año anterior reportado (> 0).
  if (f.revenueMismoMesAnoAnterior && f.revenueMismoMesAnoAnterior > 0) {
    const crecimientoPct =
      ((f.revenueActual - f.revenueMismoMesAnoAnterior) / f.revenueMismoMesAnoAnterior) * 100;
    return { crecimientoPct, metodo: "YoY" };
  }

  // 2. 3M (promedio móvil) — capa 1 siempre trae revenueMesAnterior/Hace2/Hace3,
  // así que este método está disponible en cualquier formulario ya enviado.
  const promedioActual = (f.revenueActual + f.revenueMesAnterior + f.revenueHace2Meses) / 3;
  const promedioAnterior = (f.revenueMesAnterior + f.revenueHace2Meses + f.revenueHace3Meses) / 3;
  if (promedioAnterior !== 0) {
    const crecimientoPct = ((promedioActual - promedioAnterior) / promedioAnterior) * 100;
    return { crecimientoPct, metodo: "3M" };
  }

  // 3. MoM (fallback) — solo si el promedio de 3M da denominador 0.
  if (f.revenueMesAnterior !== 0) {
    const crecimientoPct = ((f.revenueActual - f.revenueMesAnterior) / f.revenueMesAnterior) * 100;
    return { crecimientoPct, metodo: "MoM" };
  }

  // No especificado en el Excel: los tres denominadores dieron 0 (revenue
  // histórico nulo). Se asume crecimiento neutral (0%) en vez de indefinido.
  return { crecimientoPct: 0, metodo: "MoM" };
}

export function calcularKpis(f: DatosFormulario): Kpis {
  const beneficioNeto = f.revenueActual - f.costosTotales;
  const margenOperativoPct = f.revenueActual !== 0 ? (beneficioNeto / f.revenueActual) * 100 : 0;

  const { crecimientoPct, metodo: metodoCrecimiento } = calcularCrecimiento(f);

  const cac = f.clientesNuevos > 0 ? f.gastoMarketing / f.clientesNuevos : null;
  const churnPct = f.clientesActivos > 0 ? (f.clientesPerdidos / f.clientesActivos) * 100 : 0;
  const ticketPromedio = f.numeroVentas > 0 ? f.revenueActual / f.numeroVentas : null;

  const churnFraccion = churnPct / 100;
  const ltv = ticketPromedio !== null && churnFraccion > 0 ? ticketPromedio / churnFraccion : null;
  // Sin CAC o sin LTV calculables (0 clientes nuevos, 0 ventas o 0 churn) no
  // hay forma de derivar el ratio — no especificado en el Excel para estos
  // casos límite; se marca null y calcularScoring() lo trata como el tramo
  // más bajo (conservador) en vez de asumir un ratio favorable.
  const ltvCacRatio = ltv !== null && cac !== null && cac > 0 ? ltv / cac : null;

  // costosTotales = 0 => sin gasto mensual, runway efectivamente infinito.
  const runwayMeses = f.costosTotales > 0 ? f.cashOnHand / f.costosTotales : Infinity;

  const diasCartera: KpiConDato =
    f.carteraPendiente != null
      ? { valor: f.carteraPendiente / (f.revenueActual / 30), hayDato: true }
      : { valor: 0, hayDato: false };

  const ratioNominaRevenuePct =
    f.nominaTotal != null && f.revenueActual !== 0 ? (f.nominaTotal / f.revenueActual) * 100 : null;
  const revenuePorEmpleado =
    f.numeroEmpleados != null && f.numeroEmpleados > 0 ? f.revenueActual / f.numeroEmpleados : null;

  const cuota = f.cuotaMensualDeuda ?? 0;
  const sinDeuda = cuota === 0;
  const coberturaDeuda = {
    sinDeuda,
    ratio: sinDeuda ? null : beneficioNeto / cuota,
  };

  const revenueComprometidoPct: KpiConDato =
    f.revenueComprometidoProximoMes != null
      ? { valor: (f.revenueComprometidoProximoMes / f.revenueActual) * 100, hayDato: true }
      : { valor: 0, hayDato: false };

  // Tasa de conversión: default 0% si no se reporta (fuente de verdad del KPI).
  const tasaConversionPct: KpiConDato =
    f.prospectosActivos != null && f.prospectosActivos > 0
      ? { valor: (f.clientesNuevos / f.prospectosActivos) * 100, hayDato: true }
      : { valor: 0, hayDato: false };

  // Tasa de recompra: default 15% si no se reporta (fuente de verdad del KPI).
  const tasaRecompraPct: KpiConDato =
    f.clientesRecompra != null && f.clientesActivos > 0
      ? { valor: (f.clientesRecompra / f.clientesActivos) * 100, hayDato: true }
      : { valor: 15, hayDato: false };

  const npsSimplificado: KpiConDato =
    f.npsPromotoresPct != null && f.npsDetractoresPct != null
      ? { valor: f.npsPromotoresPct - f.npsDetractoresPct, hayDato: true }
      : { valor: 0, hayDato: false };

  const concentracionTop3Pct: KpiConDato =
    f.revenueTop3ClientesPct != null
      ? { valor: f.revenueTop3ClientesPct, hayDato: true }
      : { valor: 0, hayDato: false };

  return {
    beneficioNeto,
    margenOperativoPct,
    crecimientoPct,
    metodoCrecimiento,
    pctRevenueRecurrente: f.pctRevenueRecurrente,
    cac,
    churnPct,
    ticketPromedio,
    ltv,
    ltvCacRatio,
    runwayMeses,
    diasCartera,
    ratioNominaRevenuePct,
    revenuePorEmpleado,
    coberturaDeuda,
    revenueComprometidoPct,
    tasaConversionPct,
    tasaRecompraPct,
    npsSimplificado,
    concentracionTop3Pct,
  };
}
