import { NextRequest, NextResponse } from "next/server";
import { createEmpresa, listEmpresas } from "@/app/backend/modules/empresas/empresas.service";

export async function GET() {
  const empresas = await listEmpresas();
  return NextResponse.json(empresas);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (!body?.nombre || !body?.nit) {
    return NextResponse.json(
      { error: "nombre y nit son obligatorios" },
      { status: 400 },
    );
  }

  const empresa = await createEmpresa(body);
  return NextResponse.json(empresa, { status: 201 });
}
