
export interface Usuario {
    id: string;
    nombre: string;
    apellido: string | null;
    correo: string;
    telefono: string | null;
    estado: boolean;
    fechaCreacion: string;
    fechaActualizacion: string | null;
  }
  
  export interface UsuarioInput {
    nombre: string;
    apellido: string;
    correo: string;
    telefono: string;
    password?: string;
  }
  
  export interface UsuarioUpdateInput {
    nombre?: string;
    apellido?: string;
    correo?: string;
    telefono?: string;
    estado?: boolean;
    password?: string;
  }
  
  export interface ActionResult<T> {
    success: boolean;
    data?: T;
    error?: string;
  }

  export type UsuarioPrisma = {
    id: bigint;
    nombre: string;
    apellido: string | null;
    correo: string;
    passwordHash: string | null;
    telefono: string | null;
    estado: boolean;
    fechaCreacion: Date;
    fechaActualizacion: Date | null;
  };

  export type EstadoFormulario = "BORRADOR" | "ENVIADO";

  // Capa 1 — obligatorios para pasar el formulario a ENVIADO.
  export interface FormularioCapa1Input {
    revenueActual: number;
    revenueMesAnterior: number;
    revenueHace2Meses: number;
    revenueHace3Meses: number;
    revenueHace4Meses: number;
    revenueMismoMesAnoAnterior?: number;
    pctRevenueRecurrente: number;
    costosTotales: number;
    gastoMarketing: number;
    clientesActivos: number;
    clientesNuevos: number;
    clientesPerdidos: number;
    numeroVentas: number;
    cashOnHand: number;
  }

  // Capa 2 y 3 — opcionales, nunca bloquean el envío.
  export interface FormularioOpcionalesInput {
    carteraPendiente?: number;
    nominaTotal?: number;
    numeroEmpleados?: number;
    cuotaMensualDeuda?: number;
    revenueTop3ClientesPct?: number;
    revenueComprometidoProximoMes?: number;
    prospectosActivos?: number;
    clientesRecompra?: number;
    revenueUpselling?: number;
    npsPromotoresPct?: number;
    npsDetractoresPct?: number;
  }

  // Formulario de captura: todos los campos de negocio quedan opcionales a
  // nivel de tipo porque un BORRADOR puede guardarse incompleto; la
  // obligatoriedad de capa 1 se valida al pasar a ENVIADO, no al guardar.
  export type FormularioInput = Partial<FormularioCapa1Input> & FormularioOpcionalesInput;

  export interface Formulario extends FormularioInput {
    id: string;
    empresaId: string;
    periodo: string;
    estado: EstadoFormulario;
    createdAt: string;
    updatedAt: string;
    enviadoEn: string | null;
  }