// Antes de TODOS os testes: aplica as migrações no banco de teste.
// Se o banco não existir/estiver fora do ar, os testes de integração falham
// com uma mensagem clara (os unitários continuam rodando: npm run test:unit).
import { execSync } from "node:child_process"

export default function setup() {
  const url =
    process.env.DATABASE_URL_TEST ?? "postgresql://postgres:postgres@localhost:5432/db_eventos_teste?schema=public"
  if (process.argv.some((a) => a.includes("tests/unit"))) return
  try {
    execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" })
  } catch (erro) {
    console.warn(
      "\n[testes] Não foi possível preparar o banco de teste (DATABASE_URL_TEST).\n" +
        "Crie o banco db_eventos_teste ou rode só os unitários: npm run test:unit\n",
      (erro as Error).message,
    )
  }
}
