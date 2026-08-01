import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularKpis, DatosFormulario } from "./kpis";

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

function cerca(actual: number, esperado: number, tolerancia = 1e-6) {
  assert.ok(
    Math.abs(actual - esperado) < tolerancia,
    `esperaba ~${esperado}, obtuve ${actual}`,
  );
}

test("KPIs base: margen, CAC, churn, LTV/CAC, runway, cobertura de deuda", () => {
  const k = calcularKpis(BASE);
  assert.equal(k.beneficioNeto, 30000);
  cerca(k.margenOperativoPct, 30);
  assert.equal(k.cac, 250);
  cerca(k.churnPct, 2.5);
  assert.equal(k.ticketPromedio, 250);
  assert.equal(k.ltv, 10000);
  assert.equal(k.ltvCacRatio, 40);
  assert.equal(k.runwayMeses, 3);
  assert.equal(k.coberturaDeuda.sinDeuda, false);
  assert.equal(k.coberturaDeuda.ratio, 6);
});

test("Crecimiento: usa 3M cuando no hay revenue del mismo mes año anterior", () => {
  const k = calcularKpis(BASE);
  assert.equal(k.metodoCrecimiento, "3M");
  // promedio actual (100k,95k,90k)=95k vs promedio anterior (95k,90k,85k)=90k
  cerca(k.crecimientoPct, ((95000 - 90000) / 90000) * 100);
});

test("Crecimiento: usa YoY si hay revenue del mismo mes año anterior > 0", () => {
  const k = calcularKpis({ ...BASE, revenueMismoMesAnoAnterior: 80000 });
  assert.equal(k.metodoCrecimiento, "YoY");
  cerca(k.crecimientoPct, ((100000 - 80000) / 80000) * 100); // 25%
});

test("Crecimiento: cae a MoM si el promedio de 3M da denominador 0", () => {
  const k = calcularKpis({
    ...BASE,
    revenueMismoMesAnoAnterior: 0,
    revenueMesAnterior: 0,
    revenueHace2Meses: 0,
    revenueHace3Meses: 0,
  });
  // promedioAnterior = (0+0+0)/3 = 0 -> cae a MoM, pero revenueMesAnterior
  // también es 0 -> ambos denominadores son 0, se asume 0% (neutral).
  assert.equal(k.metodoCrecimiento, "MoM");
  assert.equal(k.crecimientoPct, 0);
});

test("Inputs opcionales ausentes: defaults documentados y hayDato=false", () => {
  const k = calcularKpis({
    ...BASE,
    carteraPendiente: undefined,
    cuotaMensualDeuda: undefined,
    revenueTop3ClientesPct: undefined,
    revenueComprometidoProximoMes: undefined,
    prospectosActivos: undefined,
    clientesRecompra: undefined,
    npsPromotoresPct: undefined,
    npsDetractoresPct: undefined,
  });
  assert.equal(k.diasCartera.hayDato, false);
  assert.equal(k.coberturaDeuda.sinDeuda, true);
  assert.equal(k.coberturaDeuda.ratio, null);
  assert.equal(k.concentracionTop3Pct.hayDato, false);
  assert.equal(k.revenueComprometidoPct.hayDato, false);
  assert.equal(k.tasaConversionPct.hayDato, false);
  assert.equal(k.tasaConversionPct.valor, 0); // default documentado del KPI
  assert.equal(k.tasaRecompraPct.hayDato, false);
  assert.equal(k.tasaRecompraPct.valor, 15); // default documentado del KPI
  assert.equal(k.npsSimplificado.hayDato, false);
});

test("División por cero: CAC/LTV null en vez de Infinity/NaN", () => {
  const k = calcularKpis({ ...BASE, clientesNuevos: 0, numeroVentas: 0 });
  assert.equal(k.cac, null);
  assert.equal(k.ticketPromedio, null);
  assert.equal(k.ltv, null);
  assert.equal(k.ltvCacRatio, null);
});

test("Runway: Infinity cuando costosTotales = 0 (sin gasto mensual)", () => {
  const k = calcularKpis({ ...BASE, costosTotales: 0 });
  assert.equal(k.runwayMeses, Infinity);
  assert.equal(k.beneficioNeto, 100000);
});
