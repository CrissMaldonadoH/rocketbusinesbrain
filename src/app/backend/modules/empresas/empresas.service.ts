import { prisma } from "@/app/backend/db/prisma";

export function listEmpresas() {
  return prisma.empresa.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export function getEmpresaById(id: string) {
  return prisma.empresa.findUnique({
    where: { id },
    include: { formularios: true, resultados: true },
  });
}

export function createEmpresa(data: { nombre: string; nit: string; sector?: string }) {
  return prisma.empresa.create({ data });
}
