# Indicadores

Motor de cálculo del Business Health Score. Implementa, celda por celda, las
fórmulas y tablas de la hoja "Score Rules" de `Salud_Empresarial_v3.xlsx`
(cliente Be Rocket) — ver también la nota de proyecto
`salud-empresarial-scoring-model` para el detalle de los 21 inputs y las 5
dimensiones.

- `scoreRules.ts` — tablas de rangos/puntos y pesos, tal cual el Excel.
- `kpis.ts` — fórmulas derivadas (margen, crecimiento adaptativo YoY/3M/MoM,
  CAC, churn, LTV, runway, etc.) a partir de un formulario ya validado.
- `scoring.ts` — combina KPIs + tablas en las 5 sub-dimensiones (S1-S5) y el
  score final ponderado.
- `alertas.ts` — alertas automáticas, independientes del score.
- `indicadores.service.ts` — orquesta todo y persiste el resultado en
  `ResultadoHistorico`. Se dispara automáticamente desde
  `enviarFormulario()` en el módulo `formularios`.

Pruebas: `npm run test:indicadores` (usa el runner nativo de Node vía
`tsx`, incluye un caso de referencia calculado a mano contra las tablas del
Excel para verificar paridad exacta).

**Supuestos no cubiertos explícitamente por el Excel** (documentados también
como comentarios en el código, ajustar si el cliente da una respuesta
distinta):
- S4b (días de cartera) y S4d (concentración top-3) usan el mismo default
  neutral de 40 puntos que S5 cuando el input opcional no se reportó — el
  Excel solo documenta ese default para S5.
- S3 (LTV/CAC) usa el tramo más bajo (10 pts) cuando el ratio no se puede
  calcular (0 clientes nuevos, 0 ventas o 0 churn en el mes).
- Crecimiento: si los tres métodos (YoY, 3M, MoM) caen en división por cero
  por falta de revenue histórico, se asume 0% (neutral) en vez de indefinido.
