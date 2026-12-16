// Ajudantes dos testes de integração.
import { readFileSync } from "node:fs"
import path from "node:path"
import { Client } from "pg"

// Recarrega a carga inicial (TRUNCATE + dados de exemplo) no banco de teste.
export async function recarregarDados(): Promise<void> {
  const cliente = new Client({ connectionString: process.env.DATABASE_URL })
  await cliente.connect()
  try {
    await cliente.query(readFileSync(path.resolve(__dirname, "../../prisma/sql/dml.sql"), "utf8"))
  } finally {
    await cliente.end()
  }
}

export async function sql<T = Record<string, unknown>>(consulta: string, params: unknown[] = []): Promise<T[]> {
  const cliente = new Client({ connectionString: process.env.DATABASE_URL })
  await cliente.connect()
  try {
    return (await cliente.query(consulta, params)).rows as T[]
  } finally {
    await cliente.end()
  }
}

// CPFs de TESTE (válidos só no cálculo dos dígitos).
export const CPF_TESTE = "52998224725"
export const CPF_TESTE_2 = "11144477735"
