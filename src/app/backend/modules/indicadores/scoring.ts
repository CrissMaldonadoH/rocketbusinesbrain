import { Kpis } from "./kpis";
import {
  PESOS_DIMENSIONES,
  PESOS_S2,
  PESOS_S4,
  PESOS_S5,
  PUNTOS_S4C_SIN_DEUDA,
  PUNTOS_SIN_DATO_S5,
  TABLA_S1_MARGEN,
  TABLA_S2A_CRECIMIENTO,
  TABLA_S2B_RECURRENCIA,
  TABLA_S3_LTV_CAC,
  TABLA_S4A_RUNWAY,
  TABLA_S4B_DIAS_CARTERA,
  TABLA_S4C_COBERTURA_DEUDA,
  TABLA_S4D_CONCENTRACION_TOP3,
  TABLA_S5A_REVENUE_COMPROMETIDO,
  TABLA_S5B_TASA_CONVERSION,
  TABLA_S5C_TASA_RECOMPRA,
  TABLA_S5D_NPS,
  puntajePorRango,
  puntajePorRangoInverso,
} from "./scoreRules";

export interface SubScore {
  puntos: number;
  detalle: Record<string, number>;
}

export interface ResultadoScoring {
  s1: number;
  s2: SubScore;
  s3: number;
  s4: SubScore;
  s5: SubScore;
  scoreFinal: number;
}

// S3 (LTV/CAC): sin ratio calculable (ver comentario en kpis.ts) se asume el
// tramo más bajo — conservador, no está definido explícitamente en el Excel.
const PUNTOS_S3_SIN_DATO = 10;

export function calcularScoring(kpis: Kpis): ResultadoScoring {
  const s1 = puntajePorRango(kpis.margenOperativoPct, TABLA_S1_MARGEN);

  const s2a = puntajePorRango(kpis.crecimientoPct, TABLA_S2A_CRECIMIENTO);
  const s2b = puntajePorRango(kpis.pctRevenueRecurrente, TABLA_S2B_RECURRENCIA);
  const s2Puntos = Math.round(s2a * PESOS_S2.crecimiento + s2b * PESOS_S2.recurrencia);

  const s3 =
    kpis.ltvCacRatio !== null ? puntajePorRango(kpis.ltvCacRatio, TABLA_S3_LTV_CAC) : PUNTOS_S3_SIN_DATO;

  const s4a = puntajePorRango(kpis.runwayMeses, TABLA_S4A_RUNWAY);
  // S4b y S4d dependen de inputs opcionales de capa 2 (cartera pendiente,
  // concentración top-3) que el Excel no cubre explícitamente para el caso
  // "sin dato" dentro de S4 (a diferencia de S5, donde sí está documentado).
  // Se aplica el mismo default neutral de 40 usado en S5 por consistencia —
  // ajustar si el cliente define un valor distinto para S4.
  const s4b = kpis.diasCartera.hayDato
    ? puntajePorRangoInverso(kpis.diasCartera.valor, TABLA_S4B_DIAS_CARTERA)
    : PUNTOS_SIN_DATO_S5;
  const s4c = kpis.coberturaDeuda.sinDeuda
    ? PUNTOS_S4C_SIN_DEUDA
    : puntajePorRango(kpis.coberturaDeuda.ratio as number, TABLA_S4C_COBERTURA_DEUDA);
  const s4d = kpis.concentracionTop3Pct.hayDato
    ? puntajePorRangoInverso(kpis.concentracionTop3Pct.valor, TABLA_S4D_CONCENTRACION_TOP3)
    : PUNTOS_SIN_DATO_S5;
  const s4Puntos = Math.round(
    s4a * PESOS_S4.runway +
      s4b * PESOS_S4.diasCartera +
      s4c * PESOS_S4.coberturaDeuda +
      s4d * PESOS_S4.concentracionTop3,
  );

  const s5a = kpis.revenueComprometidoPct.hayDato
    ? puntajePorRango(kpis.revenueComprometidoPct.valor, TABLA_S5A_REVENUE_COMPROMETIDO)
    : PUNTOS_SIN_DATO_S5;
  const s5b = kpis.tasaConversionPct.hayDato
    ? puntajePorRango(kpis.tasaConversionPct.valor, TABLA_S5B_TASA_CONVERSION)
    : PUNTOS_SIN_DATO_S5;
  const s5c = kpis.tasaRecompraPct.hayDato
    ? puntajePorRango(kpis.tasaRecompraPct.valor, TABLA_S5C_TASA_RECOMPRA)
    : PUNTOS_SIN_DATO_S5;
  const s5d = kpis.npsSimplificado.hayDato
    ? puntajePorRango(kpis.npsSimplificado.valor, TABLA_S5D_NPS)
    : PUNTOS_SIN_DATO_S5;
  const s5Puntos = Math.round(
    s5a * PESOS_S5.revenueComprometido +
      s5b * PESOS_S5.tasaConversion +
      s5c * PESOS_S5.tasaRecompra +
      s5d * PESOS_S5.nps,
  );

  const scoreFinal = Math.round(
    s1 * PESOS_DIMENSIONES.s1 +
      s2Puntos * PESOS_DIMENSIONES.s2 +
      s3 * PESOS_DIMENSIONES.s3 +
      s4Puntos * PESOS_DIMENSIONES.s4 +
      s5Puntos * PESOS_DIMENSIONES.s5,
  );

  return {
    s1,
    s2: { puntos: s2Puntos, detalle: { crecimiento: s2a, recurrencia: s2b } },
    s3,
    s4: {
      puntos: s4Puntos,
      detalle: { runway: s4a, diasCartera: s4b, coberturaDeuda: s4c, concentracionTop3: s4d },
    },
    s5: {
      puntos: s5Puntos,
      detalle: { revenueComprometido: s5a, tasaConversion: s5b, tasaRecompra: s5c, nps: s5d },
    },
    scoreFinal,
  };
}
