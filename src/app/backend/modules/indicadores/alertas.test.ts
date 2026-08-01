import { test } from "node:test";
import assert from "node:assert/strict";
import { Kpis } from "./kpis";
import { evaluarAlertas } from "./alertas";

function kpisBase(overrides: Partial<Kpis>): Kpis {
  return {
    beneficioNeto: 0,
    margenOperativoPct: 15, // lejos de cualquier umbral, para no disparar la alerta INFO sin querer
    crecimientoPct: 0,
    metodoCrecimiento: "3M",
    pctRevenueRecurrente: 0,
    cac: null,
    churnPct: 0,
    ticketPromedio: null,
    ltv: null,
    ltvCacRatio: null,
    runwayMeses: 12,
    diasCartera: { valor: 0, hayDato: false },
    ratioNominaRevenuePct: null,
    revenuePorEmpleado: null,
    coberturaDeuda: { sinDeuda: true, ratio: null },
    revenueComprometidoPct: { valor: 0, hayDato: false },
    tasaConversionPct: { valor: 0, hayDato: false },
    tasaRecompraPct: { valor: 0, hayDato: false },
    npsSimplificado: { valor: 0, hayDato: false },
    concentracionTop3Pct: { valor: 0, hayDato: false },
    ...overrides,
  };
}

function categorias(alertas: ReturnType<typeof evaluarAlertas>) {
  return alertas.map((a) => `${a.nivel}:${a.categoria}`);
}

test("Sin nada fuera de rango, no dispara ninguna alerta", () => {
  assert.deepEqual(evaluarAlertas(kpisBase({})), []);
});

test("Runway < 1 mes -> crítico de insolvencia", () => {
  const alertas = evaluarAlertas(kpisBase({ runwayMeses: 0.5 }));
  assert.deepEqual(categorias(alertas), ["CRITICO:Liquidez"]);
});

test("Runway entre 1 y 2 meses -> crítico (no insolvencia, pero igual crítico)", () => {
  const alertas = evaluarAlertas(kpisBase({ runwayMeses: 1.5 }));
  assert.deepEqual(categorias(alertas), ["CRITICO:Liquidez"]);
});

test("Runway >= 2 meses -> sin alerta de liquidez", () => {
  const alertas = evaluarAlertas(kpisBase({ runwayMeses: 2 }));
  assert.deepEqual(categorias(alertas), []);
});

test("Concentración top-3 > 60% -> crítico; entre 35 y 60% -> alerta", () => {
  const critico = evaluarAlertas(
    kpisBase({ concentracionTop3Pct: { valor: 70, hayDato: true } }),
  );
  assert.deepEqual(categorias(critico), ["CRITICO:Concentración"]);

  const alerta = evaluarAlertas(
    kpisBase({ concentracionTop3Pct: { valor: 40, hayDato: true } }),
  );
  assert.deepEqual(categorias(alerta), ["ALERTA:Concentración"]);
});

test("Sin dato de concentración top-3, no se evalúa la alerta", () => {
  const alertas = evaluarAlertas(
    kpisBase({ concentracionTop3Pct: { valor: 90, hayDato: false } }),
  );
  assert.deepEqual(categorias(alertas), []);
});

test("Días de cartera > 60 -> alerta de cobro", () => {
  const alertas = evaluarAlertas(kpisBase({ diasCartera: { valor: 61, hayDato: true } }));
  assert.deepEqual(categorias(alertas), ["ALERTA:Cobro"]);
});

test("Cobertura de deuda < 1x (con deuda) -> alerta", () => {
  const alertas = evaluarAlertas(
    kpisBase({ coberturaDeuda: { sinDeuda: false, ratio: 0.5 } }),
  );
  assert.deepEqual(categorias(alertas), ["ALERTA:Deuda"]);
});

test("Sin deuda, no dispara alerta de deuda aunque el beneficio sea bajo", () => {
  const alertas = evaluarAlertas(kpisBase({ coberturaDeuda: { sinDeuda: true, ratio: null } }));
  assert.deepEqual(categorias(alertas), []);
});

test("Churn > 5% -> alerta de retención", () => {
  const alertas = evaluarAlertas(kpisBase({ churnPct: 6 }));
  assert.deepEqual(categorias(alertas), ["ALERTA:Retención"]);
});

test("Revenue comprometido < 20% -> alerta de pipeline (solo si hay dato)", () => {
  const alertas = evaluarAlertas(
    kpisBase({ revenueComprometidoPct: { valor: 10, hayDato: true } }),
  );
  assert.deepEqual(categorias(alertas), ["ALERTA:Pipeline"]);

  const sinDato = evaluarAlertas(
    kpisBase({ revenueComprometidoPct: { valor: 10, hayDato: false } }),
  );
  assert.deepEqual(categorias(sinDato), []);
});

test("Margen justo en un umbral (±0.5%) -> info de rentabilidad", () => {
  const alertas = evaluarAlertas(kpisBase({ margenOperativoPct: 10.3 }));
  assert.deepEqual(categorias(alertas), ["INFO:Rentabilidad"]);
});

test("NPS negativo -> info de satisfacción (solo si hay dato)", () => {
  const alertas = evaluarAlertas(kpisBase({ npsSimplificado: { valor: -5, hayDato: true } }));
  assert.deepEqual(categorias(alertas), ["INFO:Satisfacción"]);
});

test("Varias condiciones a la vez producen varias alertas", () => {
  const alertas = evaluarAlertas(
    kpisBase({
      runwayMeses: 0.5,
      churnPct: 10,
      concentracionTop3Pct: { valor: 80, hayDato: true },
    }),
  );
  assert.deepEqual(
    categorias(alertas).sort(),
    ["ALERTA:Retención", "CRITICO:Concentración", "CRITICO:Liquidez"].sort(),
  );
});
