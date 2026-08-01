// Tablas de rangos y pesos tal cual la hoja "Score Rules" de
// Salud_Empresarial_v3.xlsx — fuente de verdad aprobada por el cliente.
// No inventar ni ajustar números aquí sin que el cliente redefina la hoja.

export interface RangoAscendente {
  /** Valor mínimo (inclusive) para obtener estos puntos. Úsese -Infinity para el último tramo. */
  min: number;
  puntos: number;
}

export interface RangoDescendente {
  /** Valor máximo (inclusive) para obtener estos puntos. Úsese Infinity para el último tramo. */
  max: number;
  puntos: number;
}

/** Para métricas donde "más alto es mejor" (ej. margen, crecimiento). */
export function puntajePorRango(valor: number, tabla: RangoAscendente[]): number {
  const tramo = tabla.find((t) => valor >= t.min);
  return tramo ? tramo.puntos : tabla[tabla.length - 1].puntos;
}

/** Para métricas donde "más bajo es mejor" (ej. días de cartera, concentración). */
export function puntajePorRangoInverso(valor: number, tabla: RangoDescendente[]): number {
  const tramo = tabla.find((t) => valor <= t.max);
  return tramo ? tramo.puntos : tabla[tabla.length - 1].puntos;
}

// --- S1 · Rentabilidad — Margen Operativo (30%) -----------------------------
export const TABLA_S1_MARGEN: RangoAscendente[] = [
  { min: 20, puntos: 100 },
  { min: 10, puntos: 70 },
  { min: 5, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

// --- S2 · Crecimiento (20%) --------------------------------------------------
export const TABLA_S2A_CRECIMIENTO: RangoAscendente[] = [
  { min: 20, puntos: 100 },
  { min: 10, puntos: 80 },
  { min: 5, puntos: 60 },
  { min: 2, puntos: 40 },
  { min: 0, puntos: 20 },
  { min: -Infinity, puntos: 10 },
];

export const TABLA_S2B_RECURRENCIA: RangoAscendente[] = [
  { min: 80, puntos: 100 },
  { min: 60, puntos: 70 },
  { min: 40, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

// --- S3 · Eficiencia Comercial — LTV/CAC (15%) ------------------------------
export const TABLA_S3_LTV_CAC: RangoAscendente[] = [
  { min: 3, puntos: 100 },
  { min: 2, puntos: 70 },
  { min: 1, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

// --- S4 · Liquidez y Riesgo (25%) -------------------------------------------
export const TABLA_S4A_RUNWAY: RangoAscendente[] = [
  { min: 6, puntos: 100 },
  { min: 3, puntos: 70 },
  { min: 1, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

export const TABLA_S4B_DIAS_CARTERA: RangoDescendente[] = [
  { max: 30, puntos: 100 },
  { max: 45, puntos: 70 },
  { max: 60, puntos: 40 },
  { max: Infinity, puntos: 10 },
];

export const TABLA_S4C_COBERTURA_DEUDA: RangoAscendente[] = [
  { min: 3, puntos: 100 },
  { min: 2, puntos: 70 },
  { min: 1, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];
export const PUNTOS_S4C_SIN_DEUDA = 70;

export const TABLA_S4D_CONCENTRACION_TOP3: RangoDescendente[] = [
  { max: 25, puntos: 100 },
  { max: 40, puntos: 70 },
  { max: 60, puntos: 40 },
  { max: Infinity, puntos: 10 },
];

// --- S5 · Pipeline y Futuro (10%) -------------------------------------------
// Todos los sub-indicadores usan 40 puntos ("posición neutral") cuando el
// input opcional no se reportó — ver calcularScoring() en scoring.ts.
export const TABLA_S5A_REVENUE_COMPROMETIDO: RangoAscendente[] = [
  { min: 60, puntos: 100 },
  { min: 40, puntos: 70 },
  { min: 20, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

export const TABLA_S5B_TASA_CONVERSION: RangoAscendente[] = [
  { min: 30, puntos: 100 },
  { min: 15, puntos: 70 },
  { min: 5, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

export const TABLA_S5C_TASA_RECOMPRA: RangoAscendente[] = [
  { min: 40, puntos: 100 },
  { min: 20, puntos: 70 },
  { min: 10, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

export const TABLA_S5D_NPS: RangoAscendente[] = [
  { min: 40, puntos: 100 },
  { min: 10, puntos: 70 },
  { min: 0, puntos: 40 },
  { min: -Infinity, puntos: 10 },
];

export const PUNTOS_SIN_DATO_S5 = 40;

// --- Ponderación del score final --------------------------------------------
export const PESOS_DIMENSIONES = {
  s1: 0.3,
  s2: 0.2,
  s3: 0.15,
  s4: 0.25,
  s5: 0.1,
} as const;

export const PESOS_S2 = { crecimiento: 0.7, recurrencia: 0.3 } as const;
export const PESOS_S4 = { runway: 0.4, diasCartera: 0.25, coberturaDeuda: 0.2, concentracionTop3: 0.15 } as const;
export const PESOS_S5 = { revenueComprometido: 0.4, tasaConversion: 0.25, tasaRecompra: 0.2, nps: 0.15 } as const;
