import { NextRequest, NextResponse } from "next/server";
import {
  guardarBorrador,
  listarFormularios,
  FormularioYaEnviadoError,
} from "@/app/backend/modules/formularios/formularios.service";

export async function GET(request: NextRequest) {
  const empresaId = request.nextUrl.searchParams.get("empresaId");
  if (!empresaId) {
    return NextResponse.json({ error: "empresaId es obligatorio" }, { status: 400 });
  }

  const formularios = await listarFormularios(empresaId);
  return NextResponse.json(formularios);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { empresaId, periodo, ...campos } = body ?? {};
  console.log(body)
  if (!empresaId || !periodo) {
    return NextResponse.json(
      { error: "empresaId y periodo son obligatorios" },
      { status: 400 },
    );
  }

  try {
    const formulario = await guardarBorrador(empresaId, periodo, campos);
    return NextResponse.json(formulario, { status: 200 });
  } catch (err) {
    if (err instanceof FormularioYaEnviadoError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
    throw err;
  }
}
