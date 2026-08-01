import { test } from "node:test";
import assert from "node:assert/strict";
import { puntajePorRango, puntajePorRangoInverso, TABLA_S1_MARGEN, TABLA_S4B_DIAS_CARTERA } from "./scoreRules";

test("puntajePorRango: tramo superior e inferior de S1 margen", () => {
  assert.equal(puntajePorRango(25, TABLA_S1_MARGEN), 100);
  assert.equal(puntajePorRango(20, TABLA_S1_MARGEN), 100); // límite inclusive
  assert.equal(puntajePorRango(19.9, TABLA_S1_MARGEN), 70);
  assert.equal(puntajePorRango(10, TABLA_S1_MARGEN), 70);
  assert.equal(puntajePorRango(9.9, TABLA_S1_MARGEN), 40);
  assert.equal(puntajePorRango(5, TABLA_S1_MARGEN), 40);
  assert.equal(puntajePorRango(4.9, TABLA_S1_MARGEN), 10);
  assert.equal(puntajePorRango(-50, TABLA_S1_MARGEN), 10);
});

test("puntajePorRangoInverso: tramos de días de cartera (más bajo es mejor)", () => {
  assert.equal(puntajePorRangoInverso(10, TABLA_S4B_DIAS_CARTERA), 100);
  assert.equal(puntajePorRangoInverso(30, TABLA_S4B_DIAS_CARTERA), 100); // límite inclusive
  assert.equal(puntajePorRangoInverso(31, TABLA_S4B_DIAS_CARTERA), 70);
  assert.equal(puntajePorRangoInverso(45, TABLA_S4B_DIAS_CARTERA), 70);
  assert.equal(puntajePorRangoInverso(46, TABLA_S4B_DIAS_CARTERA), 40);
  assert.equal(puntajePorRangoInverso(60, TABLA_S4B_DIAS_CARTERA), 40);
  assert.equal(puntajePorRangoInverso(61, TABLA_S4B_DIAS_CARTERA), 10);
  assert.equal(puntajePorRangoInverso(1000, TABLA_S4B_DIAS_CARTERA), 10);
});
