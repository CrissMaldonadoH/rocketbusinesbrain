import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularKpis, DatosFormulario, Kpis } from "./kpis";
import { calcularScoring } from "./scoring";

const BASE: DatosFormulario = {
  revenueActual: 100000,
  revenueMesAnterior: 95000,
  revenueHace2Meses: 90000,
  revenueHace3Meses: 85000,
  revenueHace4Meses: 80000,
  revenueMismoMesAnoAnterior: 0,
  pctRevenueRecurrente: 70,
  costosTotales: 70000,
  gastoMarketing: 5000,
  clientesActivos: 200,
  clientesNuevos: 20,
  clientesPerdidos: 5,
  numeroVentas: 400,
  cashOnHand: 210000,
  carteraPendiente: 15000,
  nominaTotal: 30000,
  numeroEmpleados: 10,
  cuotaMensualDeuda: 5000,
  revenueTop3ClientesPct: 30,
  revenueComprometidoProximoMes: 60000,
  prospectosActivos: 100,
  clientesRecompra: 50,
  revenueUpselling: 2000,
  npsPromotoresPct: 60,
  npsDetractoresPct: 10,
};

// Caso de referencia calculado a mano a partir de las tablas del Excel, para
// verificar que el pipeline completo kpis -> scoring reproduce exactamente
// los mismos puntos y el mismo score final ponderado.
test("Caso de referencia: empresa saludable de ejemplo", () => {
  const kpis = calcularKpis(BASE);
  const r = calcularScoring(kpis);

  assert.equal(r.s1, 100); // margen 30% -> tramo >20%
  assert.equal(r.s2.detalle.crecimiento, 60); // ~5.56% -> tramo 5-10%
  assert.equal(r.s2.detalle.recurrencia, 70); // 70% -> tramo 60-80%
  assert.equal(r.s2.puntos, 63); // round(60*0.7 + 70*0.3)
  assert.equal(r.s3, 100); // LTV/CAC = 40x -> tramo >3x

  assert.equal(r.s4.detalle.runway, 70); // runway = 3 meses -> tramo 3-6
  assert.equal(r.s4.detalle.diasCartera, 100); // 4.5 días -> tramo <30
  assert.equal(r.s4.detalle.coberturaDeuda, 100); // 6x -> tramo >3x
  assert.equal(r.s4.detalle.concentracionTop3, 70); // 30% -> tramo 25-40%
  assert.equal(r.s4.puntos, 84); // round(70*.4+100*.25+100*.2+70*.15)

  assert.equal(r.s5.detalle.revenueComprometido, 100); // 60% -> tramo >=60%
  assert.equal(r.s5.detalle.tasaConversion, 70); // 20% -> tramo 15-30%
  assert.equal(r.s5.detalle.tasaRecompra, 70); // 25% -> tramo 20-40%
  assert.equal(r.s5.detalle.nps, 100); // 50 -> tramo >40
  assert.equal(r.s5.puntos, 87); // round(100*.4+70*.25+70*.2+100*.15)

  // round(100*.30 + 63*.20 + 100*.15 + 84*.25 + 87*.10) = round(87.3)
  assert.equal(r.scoreFinal, 87);
});

// Kpis mínimo, se sobreescriben solo los campos relevantes por test.
function kpisBase(overrides: Partial<Kpis>): Kpis {
  return {
    beneficioNeto: 0,
    margenOperativoPct: 0,
    crecimientoPct: 0,
    metodoCrecimiento: "3M",
    pctRevenueRecurrente: 0,
    cac: null,
    churnPct: 0,
    ticketPromedio: null,
    ltv: null,
    ltvCacRatio: null,
    runwayMeses: 0,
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

test("S3 sin ratio calculable (ltvCacRatio null) usa el tramo más bajo (10 pts)", () => {
  const r = calcularScoring(kpisBase({ ltvCacRatio: null }));
  assert.equal(r.s3, 10);
});

test("S4c: sin deuda da 70 puntos fijos sin importar el resto", () => {
  const r = calcularScoring(kpisBase({ coberturaDeuda: { sinDeuda: true, ratio: null } }));
  assert.equal(r.s4.detalle.coberturaDeuda, 70);
});

test("S4b/S4d: sin dato de capa 2 caen al default neutral de 40", () => {
  const r = calcularScoring(
    kpisBase({
      diasCartera: { valor: 0, hayDato: false },
      concentracionTop3Pct: { valor: 0, hayDato: false },
    }),
  );
  assert.equal(r.s4.detalle.diasCartera, 40);
  assert.equal(r.s4.detalle.concentracionTop3, 40);
});

test("S5: todos los sub-indicadores sin dato caen al default neutral de 40", () => {
  const r = calcularScoring(
    kpisBase({
      revenueComprometidoPct: { valor: 0, hayDato: false },
      tasaConversionPct: { valor: 0, hayDato: false },
      tasaRecompraPct: { valor: 0, hayDato: false },
      npsSimplificado: { valor: 0, hayDato: false },
    }),
  );
  assert.equal(r.s5.detalle.revenueComprometido, 40);
  assert.equal(r.s5.detalle.tasaConversion, 40);
  assert.equal(r.s5.detalle.tasaRecompra, 40);
  assert.equal(r.s5.detalle.nps, 40);
  assert.equal(r.s5.puntos, 40); // round(40*.4+40*.25+40*.2+40*.15) = 40
});

test("Runway infinito (sin costos) cae en el tramo top de S4a", () => {
  const r = calcularScoring(kpisBase({ runwayMeses: Infinity }));
  assert.equal(r.s4.detalle.runway, 100);
});
