# Formularios de captura

Definición funcional del formulario mensual de datos por empresa. Fuente de
verdad de los campos: `Salud_Empresarial_v3.xlsx` (hoja "Inputs") — ver también
la memoria del proyecto sobre el modelo de scoring. **No agregar ni quitar
campos sin que venga del cliente.**

## Periodicidad y llave

- Un `Formulario` = una empresa + un período (mes). `periodo` se guarda como el
  primer día del mes (`YYYY-MM-01`).
- Llave única: `(empresaId, periodo)`. No puede haber dos formularios del mismo
  mes para la misma empresa.
- No se permite capturar un período futuro. El período por defecto al abrir el
  formulario es el mes calendario anterior al actual (se reporta el mes que ya
  cerró).

## Estados

- `BORRADOR`: guardado parcial, se puede seguir editando. Permite guardar
  aunque falten campos de capa 2/3 (y en teoría de capa 1, aunque la UI debe
  advertir que no se podrá enviar sin ellos).
- `ENVIADO`: el usuario confirmó el mes como completo. A partir de aquí el
  motor de indicadores puede tomarlo como dato válido para calcular el score
  del período. Editable solo por `ADMIN`, o por la empresa dentro de una
  ventana corta (ej. 5 días) después del envío — **pendiente de decisión de
  negocio, dejar el campo `estado` listo mientras tanto**.

## Secciones (por capa, igual que el Excel del cliente)

### Capa 1 — obligatoria para poder pasar el formulario a `ENVIADO`

| Campo | Tipo | Validación |
|---|---|---|
| `periodo` | fecha (día 1 del mes) | requerido, único por empresa, no futuro |
| `revenueActual` | monto | requerido, ≥ 0 |
| `revenueMesAnterior` | monto | requerido, ≥ 0 |
| `revenueHace2Meses` | monto | requerido, ≥ 0 |
| `revenueHace3Meses` | monto | requerido, ≥ 0 |
| `revenueHace4Meses` | monto | requerido, ≥ 0 |
| `revenueMismoMesAnoAnterior` | monto | opcional, default 0, ≥ 0 |
| `pctRevenueRecurrente` | % | requerido, 0–100 |
| `costosTotales` | monto | requerido, ≥ 0 |
| `gastoMarketing` | monto | requerido, ≥ 0 |
| `clientesActivos` | entero | requerido, ≥ 0 |
| `clientesNuevos` | entero | requerido, ≥ 0 |
| `clientesPerdidos` | entero | requerido, ≥ 0, ≤ `clientesActivos` |
| `numeroVentas` | entero | requerido, ≥ 0 |
| `cashOnHand` | monto | requerido, ≥ 0 |

Nota UX: `revenueMesAnterior`, `revenueHace2Meses`, `revenueHace3Meses` y
`revenueHace4Meses` se pueden precargar (solo lectura, editable) desde los
formularios ya `ENVIADO`s de esos meses si existen, para no obligar a la
empresa a volver a digitarlos — pendiente de validar con Cristian en el diseño
de UI.

### Capa 2 — recomendada, alta prioridad diagnóstica (no bloquea el envío)

| Campo | Tipo | Validación |
|---|---|---|
| `carteraPendiente` | monto | opcional, ≥ 0 |
| `nominaTotal` | monto | opcional, ≥ 0 |
| `numeroEmpleados` | entero | opcional, ≥ 0 |
| `cuotaMensualDeuda` | monto | opcional, ≥ 0 (se captura `0` cuando no hay deuda, no se deja vacío) |
| `revenueTop3ClientesPct` | % | opcional, 0–100 |
| `revenueComprometidoProximoMes` | monto | opcional, ≥ 0 |

### Capa 3 — opcional, enriquece el diagnóstico

| Campo | Tipo | Validación |
|---|---|---|
| `prospectosActivos` | entero | opcional, ≥ 0 |
| `clientesRecompra` | entero | opcional, ≥ 0, ≤ `clientesActivos` |
| `revenueUpselling` | monto | opcional, ≥ 0 |
| `npsPromotoresPct` | % | opcional, 0–100 |
| `npsDetractoresPct` | % | opcional, 0–100, y `npsPromotoresPct + npsDetractoresPct ≤ 100` |

Los campos vacíos de capa 2/3 **no se rellenan con el default de negocio en la
base de datos** (quedan `null`): los defaults (ej. 15% de recompra, 0% de
conversión, 40 puntos de "posición neutral") son responsabilidad del motor de
indicadores al calcular el score, no del formulario.

## Validaciones transversales

- Todos los montos y porcentajes se guardan como no-negativos; el frontend
  debe bloquear el envío del formulario si algún campo de capa 1 falta o si
  alguna validación de rango falla.
- Los campos de capa 2/3 nunca bloquean el paso a `ENVIADO`, solo capa 1.
- `periodo` no editable una vez creado el formulario (si se necesita corregir
  el mes, se elimina y se vuelve a crear, no se reasigna el período).

## Quién captura

- Rol `EMPRESA`: captura y edita el formulario de **su propia** empresa
  (`Usuario.empresaId`).
- Rol `ADMIN`: puede capturar/editar el formulario de cualquier empresa (uso
  típico: soporte, corrección de datos).

## Relación con Torre de Control

- Una empresa "no ha reportado" el mes en curso si no existe un `Formulario`
  en estado `ENVIADO` con `periodo` = mes anterior al actual. Ese es el dato
  que alimenta el filtro de incumplimiento de Torre de Control.
