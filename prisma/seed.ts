// =================================================================
// SEED — roda o script de carga inicial prisma/sql/dml.sql
// -----------------------------------------------------------------
// npm run db:seed   (também roda sozinho depois de `prisma migrate reset`)
// O SQL é a única fonte dos dados de exemplo: o mesmo arquivo serve
// para quem quiser rodar direto no psql ou no pgAdmin.
// =================================================================
import "dotenv/config"
import { readFileSync } from "node:fs"
import path from "node:path"
import { Client } from "pg"

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL não configurada no .env")

  const sql = readFileSync(path.resolve(__dirname, "sql/dml.sql"), "utf8")
  const cliente = new Client({ connectionString: url })
  await cliente.connect()
  try {
    await cliente.query(sql) // o script já tem BEGIN/COMMIT
    console.log("Carga inicial concluída: 4 eventos, 10 itens, 6 pedidos escolares e 2 pedidos pagos.")
  } finally {
    await cliente.end()
  }
}

main().catch((erro) => {
  console.error("Falha na carga inicial:", erro)
  process.exit(1)
})
