import { NextResponse } from "next/server";
import { obtenerFormulario } from "@/app/backend/modules/formularios/formularios.service";

export async function GET(
  _request: Request,
  { params }: { params: { empresaId: string; periodo: string } },
) {
  const { empresaId, periodo } = params;

  try {
    const formulario = await obtenerFormulario(empresaId, periodo);
    if (!formulario) {
      return NextResponse.json({ error: "Formulario no encontrado" }, { status: 404 });
    }
    return NextResponse.json(formulario);
  } catch (err) {
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }
}
