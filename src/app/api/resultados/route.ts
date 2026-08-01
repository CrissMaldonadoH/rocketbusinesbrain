import { NextRequest, NextResponse } from "next/server";
import { listarResultados } from "@/app/backend/modules/indicadores/indicadores.service";

export async function GET(request: NextRequest) {
  const empresaId = request.nextUrl.searchParams.get("empresaId");
  if (!empresaId) {
    return NextResponse.json({ error: "empresaId es obligatorio" }, { status: 400 });
  }

  const resultados = await listarResultados(empresaId);
  return NextResponse.json(resultados);
}
