import { NextResponse } from "next/server";
import {
  enviarFormulario,
  FormularioIncompletoError,
  FormularioNoEncontradoError,
} from "@/app/backend/modules/formularios/formularios.service";

export async function POST(
  _request: Request,
  { params }: { params: { empresaId: string; periodo: string } },
) {
  const { empresaId, periodo } = params;

  try {
    const formulario = await enviarFormulario(empresaId, periodo);
    return NextResponse.json(formulario);
  } catch (err) {
    if (err instanceof FormularioNoEncontradoError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof FormularioIncompletoError) {
      return NextResponse.json(
        { error: err.message, camposFaltantes: err.camposFaltantes },
        { status: 422 },
      );
    }
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }
}
