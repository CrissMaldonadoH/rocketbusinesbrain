'use client';

import { useMemo, useState } from 'react';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

type EstadoFormulario = 'BORRADOR' | 'ENVIADO';
type Rol = 'EMPRESA' | 'ADMIN';

interface Usuario {
  rol: Rol;
  empresaId: string;
  empresaNombre?: string;
}

interface Empresa {
  id: string;
  nombre: string;
}

interface FormularioDatos {
  empresaId: string;
  periodo: string; // 'YYYY-MM-01'
  estado: EstadoFormulario;

  // Capa 1 — obligatoria para pasar a ENVIADO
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

  // Capa 2 — recomendada, no bloquea envío
  carteraPendiente: number | null;
  nominaTotal: number | null;
  numeroEmpleados: number | null;
  cuotaMensualDeuda: number | null;
  revenueTop3ClientesPct: number | null;
  revenueComprometidoProximoMes: number | null;

  // Capa 3 — opcional
  prospectosActivos: number | null;
  clientesRecompra: number | null;
  revenueUpselling: number | null;
  npsPromotoresPct: number | null;
  npsDetractoresPct: number | null;
}

interface FormularioCapturaProps {
  usuario: Usuario;
  /** Requerido si usuario.rol === 'ADMIN' */
  empresas?: Empresa[];
  /** Si se pasa, el formulario entra en modo edición (PUT en vez de POST) */
  formularioExistente?: (Partial<FormularioDatos> & { id: string }) | null;
  onGuardadoExitoso?: (formulario: unknown) => void;
}

type Errores = Partial<Record<keyof FormularioDatos, string>>;

type TipoCampo = 'monto' | 'porcentaje' | 'entero';

interface CampoDef {
  name: keyof FormularioDatos;
  label: string;
  tipo: TipoCampo;
  requerido?: boolean;
}

// ---------------------------------------------------------------------------
// Definición de campos por capa (fuente de verdad: Salud_Empresarial_v3.xlsx)
// ---------------------------------------------------------------------------

const CAMPOS_CAPA1_DEF: CampoDef[] = [
  { name: 'revenueActual', label: 'Revenue actual', tipo: 'monto', requerido: true },
  { name: 'revenueMesAnterior', label: 'Revenue mes anterior', tipo: 'monto', requerido: true },
  { name: 'revenueHace2Meses', label: 'Revenue hace 2 meses', tipo: 'monto', requerido: true },
  { name: 'revenueHace3Meses', label: 'Revenue hace 3 meses', tipo: 'monto', requerido: true },
  { name: 'revenueHace4Meses', label: 'Revenue hace 4 meses', tipo: 'monto', requerido: true },
  { name: 'revenueMismoMesAnoAnterior', label: 'Revenue mismo mes año anterior', tipo: 'monto' },
  { name: 'pctRevenueRecurrente', label: '% Revenue recurrente', tipo: 'porcentaje', requerido: true },
  { name: 'costosTotales', label: 'Costos totales', tipo: 'monto', requerido: true },
  { name: 'gastoMarketing', label: 'Gasto en marketing', tipo: 'monto', requerido: true },
  { name: 'clientesActivos', label: 'Clientes activos', tipo: 'entero', requerido: true },
  { name: 'clientesNuevos', label: 'Clientes nuevos', tipo: 'entero', requerido: true },
  { name: 'clientesPerdidos', label: 'Clientes perdidos', tipo: 'entero', requerido: true },
  { name: 'numeroVentas', label: 'Número de ventas', tipo: 'entero', requerido: true },
  { name: 'cashOnHand', label: 'Cash on hand', tipo: 'monto', requerido: true },
];

const CAMPOS_CAPA2_DEF: CampoDef[] = [
  { name: 'carteraPendiente', label: 'Cartera pendiente', tipo: 'monto' },
  { name: 'nominaTotal', label: 'Nómina total', tipo: 'monto' },
  { name: 'numeroEmpleados', label: 'Número de empleados', tipo: 'entero' },
  { name: 'cuotaMensualDeuda', label: 'Cuota mensual de deuda', tipo: 'monto' },
  { name: 'revenueTop3ClientesPct', label: '% Revenue top 3 clientes', tipo: 'porcentaje' },
  { name: 'revenueComprometidoProximoMes', label: 'Revenue comprometido próximo mes', tipo: 'monto' },
];

const CAMPOS_CAPA3_DEF: CampoDef[] = [
  { name: 'prospectosActivos', label: 'Prospectos activos', tipo: 'entero' },
  { name: 'clientesRecompra', label: 'Clientes de recompra', tipo: 'entero' },
  { name: 'revenueUpselling', label: 'Revenue de upselling', tipo: 'monto' },
  { name: 'npsPromotoresPct', label: '% NPS promotores', tipo: 'porcentaje' },
  { name: 'npsDetractoresPct', label: '% NPS detractores', tipo: 'porcentaje' },
];

const CAMPOS_CAPA1: (keyof FormularioDatos)[] = CAMPOS_CAPA1_DEF.map((c) => c.name);

// ---------------------------------------------------------------------------
// Helpers de fecha / período
// ---------------------------------------------------------------------------

function primerDiaMesAnterior(): string {
  const hoy = new Date();
  const anio = hoy.getMonth() === 0 ? hoy.getFullYear() - 1 : hoy.getFullYear();
  const mes = hoy.getMonth() === 0 ? 11 : hoy.getMonth() - 1;
  return `${anio}-${String(mes + 1).padStart(2, '0')}-01`;
}

function periodoAInputMonth(periodo: string): string {
  return periodo ? periodo.slice(0, 7) : '';
}

function inputMonthAPeriodo(valor: string): string {
  return valor ? `${valor}-01` : '';
}

function esPeriodoFuturo(periodo: string): boolean {
  if (!periodo) return false;
  return periodo > primerDiaMesAnterior();
}

function datosIniciales(
  usuario: Usuario,
  existente?: FormularioCapturaProps['formularioExistente']
): FormularioDatos {
  return {
    empresaId: existente?.empresaId ?? usuario.empresaId,
    periodo: existente?.periodo ?? primerDiaMesAnterior(),
    estado: existente?.estado ?? 'BORRADOR',
    revenueActual: existente?.revenueActual ?? null,
    revenueMesAnterior: existente?.revenueMesAnterior ?? null,
    revenueHace2Meses: existente?.revenueHace2Meses ?? null,
    revenueHace3Meses: existente?.revenueHace3Meses ?? null,
    revenueHace4Meses: existente?.revenueHace4Meses ?? null,
    revenueMismoMesAnoAnterior: existente?.revenueMismoMesAnoAnterior ?? 0,
    pctRevenueRecurrente: existente?.pctRevenueRecurrente ?? null,
    costosTotales: existente?.costosTotales ?? null,
    gastoMarketing: existente?.gastoMarketing ?? null,
    clientesActivos: existente?.clientesActivos ?? null,
    clientesNuevos: existente?.clientesNuevos ?? null,
    clientesPerdidos: existente?.clientesPerdidos ?? null,
    numeroVentas: existente?.numeroVentas ?? null,
    cashOnHand: existente?.cashOnHand ?? null,
    carteraPendiente: existente?.carteraPendiente ?? null,
    nominaTotal: existente?.nominaTotal ?? null,
    numeroEmpleados: existente?.numeroEmpleados ?? null,
    cuotaMensualDeuda: existente?.cuotaMensualDeuda ?? null,
    revenueTop3ClientesPct: existente?.revenueTop3ClientesPct ?? null,
    revenueComprometidoProximoMes: existente?.revenueComprometidoProximoMes ?? null,
    prospectosActivos: existente?.prospectosActivos ?? null,
    clientesRecompra: existente?.clientesRecompra ?? null,
    revenueUpselling: existente?.revenueUpselling ?? null,
    npsPromotoresPct: existente?.npsPromotoresPct ?? null,
    npsDetractoresPct: existente?.npsDetractoresPct ?? null,
  };
}

// ---------------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------------

function validar(datos: FormularioDatos, estadoDestino: EstadoFormulario): Errores {
  const errores: Errores = {};

  const requerido = (campo: keyof FormularioDatos, valor: number | null) => {
    if (estadoDestino === 'ENVIADO' && (valor === null || valor === undefined)) {
      errores[campo] = 'Campo obligatorio para enviar el mes.';
    }
  };

  const noNegativo = (campo: keyof FormularioDatos, valor: number | null) => {
    if (valor !== null && valor !== undefined && valor < 0) {
      errores[campo] = 'No puede ser negativo.';
    }
  };

  const porcentaje = (campo: keyof FormularioDatos, valor: number | null) => {
    if (valor !== null && valor !== undefined && (valor < 0 || valor > 100)) {
      errores[campo] = 'Debe estar entre 0 y 100.';
    }
  };

  // Período
  if (!datos.periodo) {
    errores.periodo = 'El período es obligatorio.';
  } else if (esPeriodoFuturo(datos.periodo)) {
    errores.periodo = 'No se permite capturar un período futuro.';
  }

  // Capa 1
  for (const c of CAMPOS_CAPA1_DEF) {
    const valor = datos[c.name] as number | null;
    if (c.requerido) requerido(c.name, valor);
    noNegativo(c.name, valor);
    if (c.tipo === 'porcentaje') porcentaje(c.name, valor);
  }

  if (
    datos.clientesPerdidos !== null &&
    datos.clientesActivos !== null &&
    datos.clientesPerdidos > datos.clientesActivos
  ) {
    errores.clientesPerdidos = 'No puede ser mayor que los clientes activos.';
  }

  // Capa 2 (opcional, pero si viene debe respetar rango)
  for (const c of CAMPOS_CAPA2_DEF) {
    const valor = datos[c.name] as number | null;
    noNegativo(c.name, valor);
    if (c.tipo === 'porcentaje') porcentaje(c.name, valor);
  }

  // Capa 3 (opcional)
  for (const c of CAMPOS_CAPA3_DEF) {
    const valor = datos[c.name] as number | null;
    noNegativo(c.name, valor);
    if (c.tipo === 'porcentaje') porcentaje(c.name, valor);
  }

  if (
    datos.clientesRecompra !== null &&
    datos.clientesActivos !== null &&
    datos.clientesRecompra > datos.clientesActivos
  ) {
    errores.clientesRecompra = 'No puede ser mayor que los clientes activos.';
  }

  if (
    datos.npsPromotoresPct !== null &&
    datos.npsDetractoresPct !== null &&
    datos.npsPromotoresPct + datos.npsDetractoresPct > 100
  ) {
    const msg = 'La suma de promotores + detractores no puede superar 100%.';
    errores.npsDetractoresPct = msg;
    errores.npsPromotoresPct = errores.npsPromotoresPct ?? msg;
  }

  return errores;
}

// ---------------------------------------------------------------------------
// Input numérico reutilizable
// ---------------------------------------------------------------------------

function CampoNumerico({
  campo,
  label,
  tipo,
  requerido,
  valor,
  error,
  disabled,
  onChange,
}: {
  campo: keyof FormularioDatos;
  label: string;
  tipo: TipoCampo;
  requerido?: boolean;
  valor: number | null;
  error?: string;
  disabled?: boolean;
  onChange: (campo: keyof FormularioDatos, valor: number | null) => void;
}) {
  const step = tipo === 'entero' ? 1 : 0.01;
  const max = tipo === 'porcentaje' ? 100 : undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={campo} className="text-sm font-medium text-slate-700">
        {label} {requerido && <span className="text-red-500">*</span>}
      </label>
      <input
        id={campo}
        name={campo}
        type="number"
        min={0}
        max={max}
        step={step}
        disabled={disabled}
        value={valor ?? ''}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(campo, raw === '' ? null : Number(raw));
        }}
        className={`rounded-md border px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-2 disabled:bg-slate-100 disabled:text-slate-500 ${
          error ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 focus:ring-blue-200'
        }`}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

export default function FormularioShell({
  usuario,
  empresas = [],
  formularioExistente = null,
  onGuardadoExitoso,
}: FormularioCapturaProps) {
  const [datos, setDatos] = useState<FormularioDatos>(() =>
    datosIniciales(usuario, formularioExistente)
  );
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  const esEdicion = Boolean(formularioExistente?.id);
  const periodoBloqueado = esEdicion; // periodo no editable una vez creado
  // BORRADOR: editable siempre. ENVIADO: solo ADMIN (ventana de 5 días para EMPRESA
  // pendiente de definición de negocio; el campo `estado` queda listo para esa regla).
  const puedeEditar = datos.estado === 'BORRADOR' || usuario.rol === 'ADMIN';

  const cambiarCampo = (campo: keyof FormularioDatos, valor: number | null) => {
    setDatos((prev) => ({ ...prev, [campo]: valor }));
    setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  const faltanCamposCapa1 = useMemo(() => {
    const err = validar(datos, 'ENVIADO');
    return CAMPOS_CAPA1.some((c) => err[c]);
  }, [datos]);

  async function guardar(estadoDestino: EstadoFormulario) {
    setMensaje(null);

    const erroresValidacion = validar(datos, estadoDestino);
    setErrores(erroresValidacion);

    if (Object.keys(erroresValidacion).length > 0) {
      setMensaje({
        tipo: 'error',
        texto:
          estadoDestino === 'ENVIADO'
            ? 'Hay campos obligatorios o inválidos. Corrígelos antes de enviar el mes.'
            : 'Hay errores de validación en algunos campos.',
      });
      return;
    }

    setEnviando(true);
    try {
      const payload = { ...datos, estado: estadoDestino };
      const url = esEdicion ? `/api/formularios/${formularioExistente!.id}` : '/api/formularios';
      const metodo = esEdicion ? 'PUT' : 'POST';
    console.log('payloa =>', payload)
      const respuesta = await fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!respuesta.ok) {
        const errorBody = await respuesta.json().catch(() => null);
        console.log(errorBody)
        throw new Error(errorBody?.message ?? 'No se pudo guardar el formulario.');
      }

      const formularioGuardado = await respuesta.json();
      setDatos((prev) => ({ ...prev, estado: estadoDestino }));
      setMensaje({
        tipo: 'exito',
        texto: estadoDestino === 'ENVIADO' ? 'Formulario enviado correctamente.' : 'Borrador guardado.',
      });
      onGuardadoExitoso?.(formularioGuardado);
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Ocurrió un error al guardar.',
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      className="mx-auto max-w-4xl space-y-8 p-6"
      onSubmit={(e) => e.preventDefault()}
    >
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">
          Formulario mensual de Rocket Business Brain
        </h1>
        <p className="text-sm text-slate-500">
          Estado actual:{' '}
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              datos.estado === 'ENVIADO'
                ? 'bg-green-100 text-green-700'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            {datos.estado}
          </span>
        </p>
      </header>

      {mensaje && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            mensaje.tipo === 'exito'
              ? 'border-green-200 bg-green-50 text-green-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      {/* Empresa y período */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Empresa</label>
          {usuario.rol === 'ADMIN' ? (
            <select
              value={datos.empresaId}
              disabled={!puedeEditar}
              onChange={(e) => setDatos((prev) => ({ ...prev, empresaId: e.target.value }))}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100"
            >
              <option value="">Selecciona una empresa</option>
              {empresas.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nombre}
                </option>
              ))}
            </select>
          ) : (
            <input
              disabled
              value={usuario.empresaNombre ?? usuario.empresaId}
              className="rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-500"
            />
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="periodo" className="text-sm font-medium text-slate-700">
            Período (mes que se reporta)
          </label>
          <input
            id="periodo"
            type="month"
            disabled={periodoBloqueado || !puedeEditar}
            max={periodoAInputMonth(primerDiaMesAnterior())}
            value={periodoAInputMonth(datos.periodo)}
            onChange={(e) =>
              setDatos((prev) => ({ ...prev, periodo: inputMonthAPeriodo(e.target.value) }))
            }
            className={`rounded-md border px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-500 ${
              errores.periodo ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 focus:ring-blue-200'
            }`}
          />
          {errores.periodo && <span className="text-xs text-red-600">{errores.periodo}</span>}
          {periodoBloqueado && (
            <span className="text-xs text-slate-400">
              El período no se puede editar una vez creado el formulario.
            </span>
          )}
        </div>
      </section>

      {/* Capa 1 */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Capa 1 · Obligatoria</h2>
          <p className="text-xs text-slate-500">Necesaria para poder enviar el mes.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPOS_CAPA1_DEF.map((c) => (
            <CampoNumerico
              key={c.name}
              campo={c.name}
              label={c.label}
              tipo={c.tipo}
              requerido={c.requerido}
              valor={datos[c.name] as number | null}
              error={errores[c.name]}
              disabled={!puedeEditar}
              onChange={cambiarCampo}
            />
          ))}
        </div>
      </section>

      {/* Capa 2 */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Capa 2 · Recomendada</h2>
          <p className="text-xs text-slate-500">No bloquea el envío, mejora el diagnóstico.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPOS_CAPA2_DEF.map((c) => (
            <CampoNumerico
              key={c.name}
              campo={c.name}
              label={c.label}
              tipo={c.tipo}
              valor={datos[c.name] as number | null}
              error={errores[c.name]}
              disabled={!puedeEditar}
              onChange={cambiarCampo}
            />
          ))}
        </div>
      </section>

      {/* Capa 3 */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Capa 3 · Opcional</h2>
          <p className="text-xs text-slate-500">Enriquece el diagnóstico, no es obligatoria.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPOS_CAPA3_DEF.map((c) => (
            <CampoNumerico
              key={c.name}
              campo={c.name}
              label={c.label}
              tipo={c.tipo}
              valor={datos[c.name] as number | null}
              error={errores[c.name]}
              disabled={!puedeEditar}
              onChange={cambiarCampo}
            />
          ))}
        </div>
      </section>

      {faltanCamposCapa1 && datos.estado === 'BORRADOR' && (
        <p className="text-xs text-amber-600">
          Aún faltan campos obligatorios de Capa 1. Puedes guardar como borrador, pero no
          podrás enviar el mes hasta completarlos.
        </p>
      )}

      {!puedeEditar && (
        <p className="text-xs text-slate-400">
          Este formulario ya fue enviado. Solo un ADMIN puede editarlo (ventana de corrección
          para la empresa pendiente de definir).
        </p>
      )}

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <button
          type="button"
          disabled={enviando || !puedeEditar}
          onClick={() => guardar('BORRADOR')}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Guardar borrador
        </button>
        <button
          type="button"
          disabled={enviando || !puedeEditar}
          onClick={() => guardar('ENVIADO')}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enviando ? 'Enviando…' : 'Enviar mes'}
        </button>
      </div>
    </form>
  );
}