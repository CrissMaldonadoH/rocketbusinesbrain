import { PrismaClient } from "@prisma/client";

// Evita crear múltiples instancias de PrismaClient en desarrollo, donde
// Next.js recarga módulos en cada request (hot reload).
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Conecta apenas arranca el proceso, con reintentos, en vez de esperar a que
// la primera petición real dispare la conexión. Así absorbemos acá cualquier
// tropezón inicial de red/TLS hacia Azure en vez de que lo vea un usuario.
async function connectWithRetry(retries = 5, delayMs = 500) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await prisma.$connect();
      return;
    } catch (err) {
      if (attempt === retries) {
        console.error(
          "No se pudo conectar a la base de datos tras varios intentos:",
          err,
        );
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

void connectWithRetry();
