'use client';

import { useEffect, useMemo, useState } from 'react';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

type EstadoFormulario = 'BORRADOR' | 'ENVIADO';

interface Formulario {
  id: string;
  empresaId: string;
  periodo: string; // ISO date string
  estado: EstadoFormulario;
  createdAt: string;
  updatedAt: string;
  enviadoEn: string | null;

  // Capa 1
  revenueActual: number | null;
  revenueMesAnterior: number | null;
  revenueHace2Meses: number | null;
  revenueHace3Meses: number | null;
  revenueHace4Meses: number | null;
  revenueMismoMesAnoAnterior: number | null;
  pctRevenueRecurrente: number | null;
  costosTotales: number | null;
  gastoMarketing: number | null;
  clientesActivos: number | null;
  clientesNuevos: number | null;
  clientesPerdidos: number | null;
  numeroVentas: number | null;
  cashOnHand: number | null;

  // Capa 2
  carteraPendiente: number | null;
  nominaTotal: number | null;
  numeroEmpleados: number | null;
  cuotaMensualDeuda: number | null;
  revenueTop3ClientesPct: number | null;
  revenueComprometidoProximoMes: number | null;

  // Capa 3
  prospectosActivos: number | null;
  clientesRecompra: number | null;
  revenueUpselling: number | null;
  npsPromotoresPct: number | null;
  npsDetractoresPct: number | null;
}

interface ListaFormulariosProps {
  empresaId: string;
}

// ---------------------------------------------------------------------------
// Formateo
// ---------------------------------------------------------------------------

const formateadorMes = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const formateadorFechaHora = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const formateadorMoneda = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

function formatearPeriodo(periodo: string): string {
  const texto = formateadorMes.format(new Date(periodo));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function formatearFechaHora(fecha: string | null): string {
  if (!fecha) return '—';
  return formateadorFechaHora.format(new Date(fecha));
}

function formatearMonto(valor: number | null): string {
  if (valor === null || valor === undefined) return '—';
  return formateadorMoneda.format(valor);
}

function formatearPorcentaje(valor: number | null): string {
  if (valor === null || valor === undefined) return '—';
  return `${valor}%`;
}

function formatearEntero(valor: number | null): string {
  if (valor === null || valor === undefined) return '—';
  return new Intl.NumberFormat('es-CO').format(valor);
}

// ---------------------------------------------------------------------------
// Badge de estado
// ---------------------------------------------------------------------------

function BadgeEstado({ estado }: { estado: EstadoFormulario }) {
  const estilos =
    estado === 'ENVIADO'
      ? 'bg-green-100 text-green-700 ring-1 ring-inset ring-green-200'
      : 'bg-amber-100 text-amber-700 ring-1 ring-inset ring-amber-200';

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${estilos}`}>
      {estado === 'ENVIADO' ? '● Enviado' : '● Borrador'}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Fila de detalle (usada en el modal)
// ---------------------------------------------------------------------------

function FilaDetalle({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{valor}</span>
    </div>
  );
}


const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : 0;
};

const formatearMoneda = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v);

const formatearPct = (v: number, decimales = 1) =>
  `${(v * 100).toFixed(decimales)}%`;

const formatearDecimal = (v: number, decimales = 2) =>
  v.toFixed(decimales);

const formatearScore = (v: number) => `${Math.round(v)} / 100`;

// ────────────────────────────────────────────────────────────
// Motor de cálculo — replica la hoja "Cálculos" del Excel
// Recibe el objeto Inputs (por keys) y devuelve un objeto
// con TODOS los valores calculados, también accesibles por key.
// ────────────────────────────────────────────────────────────
function computeCalculos(d: Record<string, any>) {
  // Mapeo dinámico de celdas -> keys del JSON de Inputs
  const D9 = num(d.revenueActual);
  const D10 = num(d.revenueMesAnterior);
  const D11 = num(d.revenueHace2Meses);
  const D12 = num(d.revenueHace3Meses);
  const D13 = num(d.revenueHace4Meses);
  const D14 = num(d.revenueMismoMesAnoAnterior);
  const D15 = num(d.pctRevenueRecurrente);
  const D16 = num(d.costosTotales);
  const D17 = num(d.gastoMarketing);
  const D18 = num(d.clientesActivos);
  const D19 = num(d.clientesNuevos);
  const D20 = num(d.clientesPerdidos);
  const D21 = num(d.numeroVentas);
  const D22 = num(d.cashOnHand);
  const D25 = num(d.carteraPendiente);
  const D26 = num(d.nominaTotal);
  const D27 = num(d.numeroEmpleados);
  const D28 = num(d.cuotaMensualDeuda);
  const D29 = num(d.revenueTop3ClientesPct);
  const D30 = num(d.revenueComprometidoProximoMes);
  const D33 = num(d.prospectosActivos);
  const D34 = num(d.clientesRecompra);
  const D36 = num(d.npsPromotoresPct);
  const D37 = num(d.npsDetractoresPct);

  // ── KPIs BASE ──────────────────
  const beneficioNeto = D9 - D16;
  const margenOperativo = D9 !== 0 ? beneficioNeto / D9 : 0;

  let revenueGrowth = 0;
  let metodoCrecimiento = "";
  if (D14 > 0) {
    revenueGrowth = (D9 - D14) / D14;
    metodoCrecimiento = "YoY — mismo mes año anterior";
  } else if (D12 > 0 && D13 > 0) {
    const promActual = (D9 + D10 + D11) / 3;
    const promAnterior = (D10 + D11 + D12) / 3;
    revenueGrowth = promAnterior !== 0 ? (promActual - promAnterior) / promAnterior : 0;
    metodoCrecimiento = "Promedio móvil 3 meses";
  } else {
    revenueGrowth = D10 !== 0 ? (D9 - D10) / D10 : 0;
    metodoCrecimiento = "MoM — datos históricos insuficientes";
  }

  const pctRevenueRecurrente = D15;
  const promedioMovil3M = (D9 + D10 + D11) / 3;
  const cac = D19 === 0 ? 0 : D17 / D19;
  const churnMensual = D18 === 0 ? 0 : D20 / D18;
  const ticketPromedio = D21 === 0 ? 0 : D9 / D21;
  const ltv = D20 === 0 || D21 === 0 ? 0 : (D9 / D21) / (D20 / D18);
  const eficienciaLtvCac =
    D19 === 0 || D20 === 0 || D21 === 0 ? 0 : ltv / cac;
  const runway = D16 === 0 ? 0 : D22 / D16;

  // ── KPIs NUEVOS ───────────────
  const diasCartera = D9 === 0 ? 0 : D25 / (D9 / 30);
  const ratioNominaRevenue = D9 === 0 ? 0 : D26 / D9;
  const revenuePorEmpleado = D27 === 0 ? 0 : D9 / D27;
  const coberturaDeuda: number | "Sin deuda" =
    D28 === 0 ? "Sin deuda" : beneficioNeto / D28;
  const revenueComprometidoPct = D9 === 0 ? 0 : D30 / D9;
  const npsSimplificado = D36 - D37;
  const tasaRecompra =
    D18 === 0 ? 0 : D34 === 0 ? 0.15 : D34 / D18;
  const tasaConversion = D33 === 0 ? 0 : D19 / D33;

  // ── SCORING ────────────────────
  const s1 =
    margenOperativo > 0.2 ? 100 : margenOperativo >= 0.1 ? 70 : margenOperativo >= 0.05 ? 40 : 10;

  const s2a =
    revenueGrowth > 0.2 ? 100 :
    revenueGrowth >= 0.1 ? 80 :
    revenueGrowth >= 0.05 ? 60 :
    revenueGrowth >= 0.02 ? 40 :
    revenueGrowth >= 0 ? 20 : 10;

  const s2b = D15 >= 80 ? 100 : D15 >= 60 ? 70 : D15 >= 40 ? 40 : 10;
  const s2 = Math.round(s2a * 0.7 + s2b * 0.3);

  const s3 =
    eficienciaLtvCac > 3 ? 100 : eficienciaLtvCac >= 2 ? 70 : eficienciaLtvCac >= 1 ? 40 : 10;

  // Liquidez
  const s4a = runway > 6 ? 100 : runway >= 3 ? 70 : runway >= 1 ? 40 : 10;
  const s4b = diasCartera < 30 ? 100 : diasCartera <= 45 ? 70 : diasCartera <= 60 ? 40 : 10;
  const s4c =
    D28 === 0
      ? 70
      : (coberturaDeuda as number) > 3
      ? 100
      : (coberturaDeuda as number) >= 2
      ? 70
      : (coberturaDeuda as number) >= 1
      ? 40
      : 10;
  const s4d = D29 < 25 ? 100 : D29 <= 40 ? 70 : D29 <= 60 ? 40 : 10;
  const s4 = Math.round(s4a * 0.4 + s4b * 0.25 + s4c * 0.2 + s4d * 0.15);

  // Pipeline
  const s5a =
    revenueComprometidoPct > 0.6 ? 100 :
    revenueComprometidoPct >= 0.4 ? 70 :
    revenueComprometidoPct >= 0.2 ? 40 : 10;

  const s5b =
    D33 === 0
      ? 40
      : tasaConversion > 0.3
      ? 100
      : tasaConversion >= 0.15
      ? 70
      : tasaConversion >= 0.05
      ? 40
      : 10;

  const s5c =
    D34 === 0
      ? 40
      : tasaRecompra > 0.4
      ? 100
      : tasaRecompra >= 0.2
      ? 70
      : tasaRecompra >= 0.1
      ? 40
      : 10;

  const s5d =
    D36 === 0 && D37 === 0
      ? 40
      : npsSimplificado > 40
      ? 100
      : npsSimplificado >= 10
      ? 70
      : npsSimplificado >= 0
      ? 40
      : 10;

  const s5 = Math.round(s5a * 0.4 + s5b * 0.25 + s5c * 0.2 + s5d * 0.15);

  const businessHealthScore = Number(
    (s1 * 0.3 + s2 * 0.2 + s3 * 0.15 + s4 * 0.25 + s5 * 0.1).toFixed(1)
  );

  return {
    beneficioNeto,
    margenOperativo,
    revenueGrowth,
    metodoCrecimiento,
    pctRevenueRecurrente,
    promedioMovil3M,
    cac,
    churnMensual,
    ticketPromedio,
    ltv,
    eficienciaLtvCac,
    runway,
    diasCartera,
    ratioNominaRevenue,
    revenuePorEmpleado,
    coberturaDeuda,
    revenueComprometidoPct,
    npsSimplificado,
    tasaRecompra,
    tasaConversion,
    s1,
    s2a,
    s2b,
    s2,
    s3,
    s4a,
    s4b,
    s4c,
    s4d,
    s4,
    s5a,
    s5b,
    s5c,
    s5d,
    s5,
    businessHealthScore,
  };
}

// ────────────────────────────────────────────────────────────
// Definición declarativa de filas / secciones de la tabla.
// Cada fila se resuelve dinámicamente contra el objeto `calc`
// (basado en sus keys), no contra valores fijos.
// ────────────────────────────────────────────────────────────
type FilaKPI = {
  key: keyof ReturnType<typeof computeCalculos>;
  label: string;
  format: (v: any) => string;
};

type SeccionKPI = {
  titulo: string;
  filas: FilaKPI[];
};

const SECCIONES: SeccionKPI[] = [
  {
    titulo: "KPIs Base",
    filas: [
      { key: "beneficioNeto", label: "Beneficio neto", format: (v) => formatearMoneda(v) },
      { key: "margenOperativo", label: "Margen operativo", format: (v) => formatearPct(v) },
      { key: "revenueGrowth", label: "Revenue growth", format: (v) => formatearPct(v) },
      { key: "metodoCrecimiento", label: "Método de crecimiento aplicado", format: (v) => String(v) },
      { key: "pctRevenueRecurrente", label: "% Revenue recurrente", format: (v) => `${v}%` },
      { key: "promedioMovil3M", label: "Promedio móvil 3M actual", format: (v) => formatearMoneda(v) },
      { key: "cac", label: "CAC", format: (v) => formatearMoneda(v) },
      { key: "churnMensual", label: "Churn mensual", format: (v) => formatearPct(v) },
      { key: "ticketPromedio", label: "Ticket promedio", format: (v) => formatearMoneda(v) },
      { key: "ltv", label: "LTV", format: (v) => formatearMoneda(v) },
      { key: "eficienciaLtvCac", label: "Eficiencia LTV/CAC", format: (v) => `${formatearDecimal(v)}x` },
      { key: "runway", label: "Runway (meses)", format: (v) => formatearDecimal(v, 1) },
    ],
  },
  {
    titulo: "KPIs Nuevos",
    filas: [
      { key: "diasCartera", label: "Días de cartera", format: (v) => formatearDecimal(v, 1) },
      { key: "ratioNominaRevenue", label: "Ratio nómina/Revenue", format: (v) => formatearPct(v) },
      { key: "revenuePorEmpleado", label: "Revenue por empleado", format: (v) => formatearMoneda(v) },
      {
        key: "coberturaDeuda",
        label: "Cobertura de deuda",
        format: (v) => (typeof v === "number" ? `${formatearDecimal(v)}x` : String(v)),
      },
      { key: "revenueComprometidoPct", label: "Revenue comprometido %", format: (v) => formatearPct(v) },
      { key: "npsSimplificado", label: "NPS simplificado", format: (v) => formatearDecimal(v, 0) },
      { key: "tasaRecompra", label: "Tasa recompra", format: (v) => formatearPct(v) },
      { key: "tasaConversion", label: "Tasa conversión", format: (v) => formatearPct(v) },
    ],
  },
  {
    titulo: "Scoring — Puntajes por dimensión",
    filas: [
      { key: "s1", label: "S1 · Score Rentabilidad", format: formatearScore },
      { key: "s2a", label: "S2a · Score Tasa de Crecimiento", format: formatearScore },
      { key: "s2b", label: "S2b · Score Recurrencia", format: formatearScore },
      { key: "s2", label: "S2 · Score Crecimiento", format: formatearScore },
      { key: "s3", label: "S3 · Score Eficiencia LTV/CAC", format: formatearScore },
      { key: "s4a", label: "S4a · Score Runway", format: formatearScore },
      { key: "s4b", label: "S4b · Score Días cartera", format: formatearScore },
      { key: "s4c", label: "S4c · Score Cobertura deuda", format: formatearScore },
      { key: "s4d", label: "S4d · Score Concentración", format: formatearScore },
      { key: "s4", label: "S4 · Score Liquidez (compuesto)", format: formatearScore },
      { key: "s5a", label: "S5a · Score Rev. comprometido", format: formatearScore },
      { key: "s5b", label: "S5b · Score Tasa conversión", format: formatearScore },
      { key: "s5c", label: "S5c · Score Tasa recompra", format: formatearScore },
      { key: "s5d", label: "S5d · Score NPS", format: formatearScore },
      { key: "s5", label: "S5 · Score Pipeline (compuesto)", format: formatearScore },
    ],
  },
  {
    titulo: "Score Final Ponderado",
    filas: [
      { key: "businessHealthScore", label: "Business Health Score", format: (v) => formatearDecimal(v, 1) },
    ],
  },
];

// ────────────────────────────────────────────────────────────
// Tabla de Cálculos — construida dinámicamente a partir de las
// keys de SECCIONES + del objeto `calc` calculado en tiempo real.
// ────────────────────────────────────────────────────────────
function TablaCalculos({ data }: { data: Record<string, any> }) {
  const calc = computeCalculos(data);

  return (
    <div className="space-y-6">
      {SECCIONES.map((seccion) => (
        <section key={seccion.titulo}>
          <h4 className="mb-2 text-sm font-semibold text-slate-900">{seccion.titulo}</h4>
          <div className="w-full overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2 font-medium">KPI</th>
                  <th className="px-4 py-2 font-medium text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {seccion.filas.map((fila) => {
                  const valor = calc[fila.key];
                  return (
                    <tr key={String(fila.key)} className="hover:bg-slate-50">
                      <td className="px-4 py-2 text-slate-600">{fila.label}</td>
                      <td className="px-4 py-2 text-right font-medium text-slate-900">
                        {fila.format(valor)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modal de detalle
// ---------------------------------------------------------------------------

function ModalDetalle({
  empresaId,
  formulario,
  onCerrar,
}: {
  empresaId:string;
  formulario: Formulario;
  onCerrar: () => void;
}) {

  const [detalle, setDetalle] = useState<Record<string, any> | null>(null);
  
  useEffect(() => {
    const obtenerDetalle = async () => {
      try {
        const response = await fetch(
          `/api/formularios/${empresaId}/${formulario.periodo}`
        );
        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        setDetalle(data);
      } catch (error) {
        console.error("Error obteniendo el detalle del formulario:", error);
      }
    };
    obtenerDetalle();
  }, [empresaId, formulario.periodo]);

  // Usa la data del API si ya llegó; si no, cae al `formulario` recibido por props
  const dataInputs = detalle ?? formulario;

  return (
    <div
      style={{ margin: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4 top-0 bottom-0 w-full rigth-0"
      onClick={onCerrar}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {formatearPeriodo(formulario.periodo)}
            </h3>
            <p className="text-xs text-slate-500">ID: {formulario.id}</p>
          </div>
          <button
            onClick={onCerrar}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Cerrar"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6 px-5 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <BadgeEstado estado={formulario.estado} />
            <span className="text-xs text-slate-400">
              Creado: {formatearFechaHora(formulario.createdAt)}
            </span>
            <span className="text-xs text-slate-400">
              Actualizado: {formatearFechaHora(formulario.updatedAt)}
            </span>
          </div>

          <TablaCalculos data={dataInputs} />

        {/*
          <section>
            <h4 className="mb-1 text-sm font-semibold text-slate-900">Capa 1 · Obligatoria</h4>
            <div className="divide-y divide-slate-100">
              <FilaDetalle label="Revenue actual" valor={formatearMonto(formulario.revenueActual)} />
              <FilaDetalle label="Revenue mes anterior" valor={formatearMonto(formulario.revenueMesAnterior)} />
              <FilaDetalle label="Revenue hace 2 meses" valor={formatearMonto(formulario.revenueHace2Meses)} />
              <FilaDetalle label="Revenue hace 3 meses" valor={formatearMonto(formulario.revenueHace3Meses)} />
              <FilaDetalle label="Revenue hace 4 meses" valor={formatearMonto(formulario.revenueHace4Meses)} />
              <FilaDetalle label="Revenue mismo mes año anterior" valor={formatearMonto(formulario.revenueMismoMesAnoAnterior)} />
              <FilaDetalle label="% Revenue recurrente" valor={formatearPorcentaje(formulario.pctRevenueRecurrente)} />
              <FilaDetalle label="Costos totales" valor={formatearMonto(formulario.costosTotales)} />
              <FilaDetalle label="Gasto en marketing" valor={formatearMonto(formulario.gastoMarketing)} />
              <FilaDetalle label="Clientes activos" valor={formatearEntero(formulario.clientesActivos)} />
              <FilaDetalle label="Clientes nuevos" valor={formatearEntero(formulario.clientesNuevos)} />
              <FilaDetalle label="Clientes perdidos" valor={formatearEntero(formulario.clientesPerdidos)} />
              <FilaDetalle label="Número de ventas" valor={formatearEntero(formulario.numeroVentas)} />
              <FilaDetalle label="Cash on hand" valor={formatearMonto(formulario.cashOnHand)} />
            </div>
          </section>

          <section>
            <h4 className="mb-1 text-sm font-semibold text-slate-900">Capa 2 · Recomendada</h4>
            <div className="divide-y divide-slate-100">
              <FilaDetalle label="Cartera pendiente" valor={formatearMonto(formulario.carteraPendiente)} />
              <FilaDetalle label="Nómina total" valor={formatearMonto(formulario.nominaTotal)} />
              <FilaDetalle label="Número de empleados" valor={formatearEntero(formulario.numeroEmpleados)} />
              <FilaDetalle label="Cuota mensual de deuda" valor={formatearMonto(formulario.cuotaMensualDeuda)} />
              <FilaDetalle label="% Revenue top 3 clientes" valor={formatearPorcentaje(formulario.revenueTop3ClientesPct)} />
              <FilaDetalle label="Revenue comprometido próximo mes" valor={formatearMonto(formulario.revenueComprometidoProximoMes)} />
            </div>
          </section>

          <section>
            <h4 className="mb-1 text-sm font-semibold text-slate-900">Capa 3 · Opcional</h4>
            <div className="divide-y divide-slate-100">
              <FilaDetalle label="Prospectos activos" valor={formatearEntero(formulario.prospectosActivos)} />
              <FilaDetalle label="Clientes de recompra" valor={formatearEntero(formulario.clientesRecompra)} />
              <FilaDetalle label="Revenue de upselling" valor={formatearMonto(formulario.revenueUpselling)} />
              <FilaDetalle label="% NPS promotores" valor={formatearPorcentaje(formulario.npsPromotoresPct)} />
              <FilaDetalle label="% NPS detractores" valor={formatearPorcentaje(formulario.npsDetractoresPct)} />
            </div>
          </section>
  */}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Card de formulario
// ---------------------------------------------------------------------------

function CardFormulario({
  formulario,
  onVerMas,
}: {
  formulario: Formulario;
  onVerMas: (f: Formulario) => void;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold capitalize text-slate-900">
            {formatearPeriodo(formulario.periodo)}
          </h3>
          <BadgeEstado estado={formulario.estado} />
        </div>
        <p className="text-xs text-slate-500">
          Creado el {formatearFechaHora(formulario.createdAt)}
        </p>
        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
          <div>
            <p className="text-slate-400">Revenue actual</p>
            <p className="font-medium text-slate-700">{formatearMonto(formulario.revenueActual)}</p>
          </div>
          <div>
            <p className="text-slate-400">Cash on hand</p>
            <p className="font-medium text-slate-700">{formatearMonto(formulario.cashOnHand)}</p>
          </div>
        </div>
      </div>

      <button
        onClick={() => onVerMas(formulario)}
        className="mt-4 inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
      >
        Ver más
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Skeleton de carga
// ---------------------------------------------------------------------------

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="h-4 w-24 rounded bg-slate-200" />
        <div className="h-5 w-16 rounded-full bg-slate-200" />
      </div>
      <div className="mb-3 h-3 w-32 rounded bg-slate-200" />
      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
        <div className="h-3 w-full rounded bg-slate-200" />
        <div className="h-3 w-full rounded bg-slate-200" />
      </div>
      <div className="mt-4 h-9 w-full rounded-md bg-slate-200" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

export default function ListaFormulariosShell({ empresaId }: ListaFormulariosProps) {
  const [formularios, setFormularios] = useState<Formulario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seleccionado, setSeleccionado] = useState<Formulario | null>(null);
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | EstadoFormulario>('TODOS');

  useEffect(() => {
    if (!empresaId) return;

    const controller = new AbortController();

    async function cargarFormularios() {
      setCargando(true);
      setError(null);
      try {
        const respuesta = await fetch(`/api/formularios?empresaId=${encodeURIComponent(empresaId)}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
        });

        if (!respuesta.ok) {
          throw new Error(`Error al consultar los formularios (HTTP ${respuesta.status}).`);
        }

        const datos: Formulario[] = await respuesta.json();
        setFormularios(datos);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Ocurrió un error inesperado.');
      } finally {
        setCargando(false);
      }
    }

    cargarFormularios();
    return () => controller.abort();
  }, [empresaId]);

  const formulariosFiltrados = useMemo(() => {
    const ordenados = [...formularios].sort(
      (a, b) => new Date(b.periodo).getTime() - new Date(a.periodo).getTime()
    );
    if (filtroEstado === 'TODOS') return ordenados;
    return ordenados.filter((f) => f.estado === filtroEstado);
  }, [formularios, filtroEstado]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Formularios reportados</h1>
          <p className="text-sm text-slate-500">Historial mensual de la empresa.</p>
        </div>

        <div className="flex gap-2">
          {(['TODOS', 'ENVIADO', 'BORRADOR'] as const).map((opcion) => (
            <button
              key={opcion}
              onClick={() => setFiltroEstado(opcion)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                filtroEstado === opcion
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {opcion === 'TODOS' ? 'Todos' : opcion === 'ENVIADO' ? 'Enviados' : 'Borradores'}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {cargando && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {!cargando && !error && formulariosFiltrados.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          No hay formularios{filtroEstado !== 'TODOS' ? ` en estado "${filtroEstado}"` : ''} para esta empresa.
        </div>
      )}

      {!cargando && !error && formulariosFiltrados.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {formulariosFiltrados.map((f) => (
            <CardFormulario key={f.id} formulario={f} onVerMas={setSeleccionado} />
          ))}
        </div>
      )}

      {seleccionado && (
        <ModalDetalle empresaId={empresaId} formulario={seleccionado} onCerrar={() => setSeleccionado(null)} />
      )}
    </div>
  );
}