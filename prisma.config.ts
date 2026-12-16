// =================================================================
// CONFIGURAÇÃO DO PRISMA 7
// -----------------------------------------------------------------
// A partir do Prisma 7, o endereço do banco (DATABASE_URL) sai do
// schema.prisma e fica aqui. É o mesmo padrão do backend-csds (core).
//
// Diferença do modelo: se ainda não existe .env (ex.: no primeiro
// `npm install`, que roda `prisma generate`), o Prisma segue sem a URL.
// O `generate` não precisa do banco; os comandos de migrate/seed avisam
// que falta a DATABASE_URL.
// =================================================================
import "dotenv/config"
import { defineConfig, env } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // `npm run db:seed` roda este arquivo, que executa o script de carga
    // inicial prisma/sql/dml.sql.
    seed: "tsx prisma/seed.ts",
  },
  ...(process.env.DATABASE_URL ? { datasource: { url: env("DATABASE_URL") } } : {}),
})
