import { NextResponse } from "next/server";
import { obtenerUltimoResultado } from "@/app/backend/modules/indicadores/indicadores.service";

export async function GET(
  _request: Request,
  { params }: { params: { empresaId: string } },
) {
  const resultado = await obtenerUltimoResultado(params.empresaId);
  if (!resultado) {
    return NextResponse.json({ error: "No hay resultados para esta empresa" }, { status: 404 });
  }
  return NextResponse.json(resultado);
}
