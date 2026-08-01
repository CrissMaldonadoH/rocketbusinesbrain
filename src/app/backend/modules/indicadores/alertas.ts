import { Kpis } from "./kpis";

export type NivelAlerta = "CRITICO" | "ALERTA" | "INFO";

export interface Alerta {
  nivel: NivelAlerta;
  categoria: string;
  mensaje: string;
}

const UMBRALES_MARGEN_INFO = [5, 10, 20];
const TOLERANCIA_UMBRAL_MARGEN = 0.5;

/** Alertas automáticas: siempre se evalúan, independientes del score. */
export function evaluarAlertas(kpis: Kpis): Alerta[] {
  const alertas: Alerta[] = [];

  if (kpis.runwayMeses < 1) {
    alertas.push({
      nivel: "CRITICO",
      categoria: "Liquidez",
      mensaje: `Runway de ${kpis.runwayMeses.toFixed(1)} meses — riesgo de insolvencia.`,
    });
  } else if (kpis.runwayMeses < 2) {
    alertas.push({
      nivel: "CRITICO",
      categoria: "Liquidez",
      mensaje: `Runway de ${kpis.runwayMeses.toFixed(1)} meses, por debajo de 2 meses.`,
    });
  }

  if (kpis.concentracionTop3Pct.hayDato) {
    if (kpis.concentracionTop3Pct.valor > 60) {
      alertas.push({
        nivel: "CRITICO",
        categoria: "Concentración",
        mensaje: `Top 3 clientes representan ${kpis.concentracionTop3Pct.valor.toFixed(1)}% del revenue.`,
      });
    } else if (kpis.concentracionTop3Pct.valor > 35) {
      alertas.push({
        nivel: "ALERTA",
        categoria: "Concentración",
        mensaje: `Top 3 clientes representan ${kpis.concentracionTop3Pct.valor.toFixed(1)}% del revenue.`,
      });
    }
  }

  if (kpis.diasCartera.hayDato && kpis.diasCartera.valor > 60) {
    alertas.push({
      nivel: "ALERTA",
      categoria: "Cobro",
      mensaje: `Días de cartera: ${kpis.diasCartera.valor.toFixed(0)}.`,
    });
  }

  if (!kpis.coberturaDeuda.sinDeuda && kpis.coberturaDeuda.ratio !== null && kpis.coberturaDeuda.ratio < 1) {
    alertas.push({
      nivel: "ALERTA",
      categoria: "Deuda",
      mensaje: `Cobertura de deuda de ${kpis.coberturaDeuda.ratio.toFixed(2)}x, por debajo de 1x.`,
    });
  }

  if (kpis.churnPct > 5) {
    alertas.push({
      nivel: "ALERTA",
      categoria: "Retención",
      mensaje: `Churn mensual de ${kpis.churnPct.toFixed(1)}%.`,
    });
  }

  if (kpis.revenueComprometidoPct.hayDato && kpis.revenueComprometidoPct.valor < 20) {
    alertas.push({
      nivel: "ALERTA",
      categoria: "Pipeline",
      mensaje: `Revenue comprometido próximo mes: ${kpis.revenueComprometidoPct.valor.toFixed(1)}% del actual.`,
    });
  }

  for (const umbral of UMBRALES_MARGEN_INFO) {
    if (Math.abs(kpis.margenOperativoPct - umbral) <= TOLERANCIA_UMBRAL_MARGEN) {
      alertas.push({
        nivel: "INFO",
        categoria: "Rentabilidad",
        mensaje: `Margen operativo (${kpis.margenOperativoPct.toFixed(2)}%) está justo en el umbral de ${umbral}%.`,
      });
    }
  }

  if (kpis.npsSimplificado.hayDato && kpis.npsSimplificado.valor < 0) {
    alertas.push({
      nivel: "INFO",
      categoria: "Satisfacción",
      mensaje: "NPS negativo: hay más detractores que promotores.",
    });
  }

  return alertas;
}
