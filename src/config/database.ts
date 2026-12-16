// =================================================================
// CONEXÃO COM O BANCO (Prisma 7 + adapter do PostgreSQL)
// -----------------------------------------------------------------
// Existe UM PrismaClient só no projeto (padrão singleton), igual ao
// backend-csds. Cada `new PrismaClient()` abre conexões próprias com o
// banco; criar vários esgota o PostgreSQL. Ninguém mais faz `new`:
// o container.ts entrega este aqui para os repositórios.
//
// No Prisma 7 a conexão passa por um "driver adapter" (@prisma/adapter-pg).
// =================================================================
import "dotenv/config"
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error("DATABASE_URL não configurada no .env")
}

const adapter = new PrismaPg({ connectionString: databaseUrl, max: 10 })

declare global {
  var __prismaEventos: PrismaClient | undefined
}

// Em desenvolvimento o `tsx watch` recarrega os arquivos a cada Ctrl+S.
// Guardar no `global` evita abrir um cliente novo a cada recarga.
export const prisma = global.__prismaEventos ?? new PrismaClient({ adapter })

if (process.env.NODE_ENV !== "production") {
  global.__prismaEventos = prisma
}
