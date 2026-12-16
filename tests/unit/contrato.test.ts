// =================================================================
// CONTRATO: toda rota do Express precisa estar no docs/openapi.yaml
// (e vice-versa). Se alguém criar uma rota e esquecer de documentar,
// este teste quebra.
// =================================================================
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { carregarOpenApi } from "../../src/config/api-docs"

const PASTA_ROTAS = path.resolve(__dirname, "../../src/routes")

// Lê src/routes/index.ts: routes.use("/admin", adminRoutes) -> admin.routes.ts tem prefixo /admin
function prefixos(): Record<string, string> {
  const indice = readFileSync(path.join(PASTA_ROTAS, "index.ts"), "utf8")
  const mapa: Record<string, string> = {}
  for (const [, prefixo, nome] of indice.matchAll(/routes\.use\("([^"]+)",\s*(\w+)Routes\)/g)) mapa[nome] = prefixo
  return mapa
}

function rotasDoExpress(): string[] {
  const mapa = prefixos()
  const rotas: string[] = []
  for (const arquivo of readdirSync(PASTA_ROTAS).filter((a) => a.endsWith(".routes.ts"))) {
    const conteudo = readFileSync(path.join(PASTA_ROTAS, arquivo), "utf8")
    for (const [, nome, metodo, caminho] of conteudo.matchAll(/(\w+)Routes\.(get|post|patch|delete)\(\s*"([^"]*)"/g)) {
      const completo = (mapa[nome] + (caminho === "/" ? "" : caminho)).replace(/:(\w+)/g, "{$1}")
      rotas.push(`${metodo.toUpperCase()} ${completo}`)
    }
  }
  return rotas.sort()
}

function rotasDoContrato(): string[] {
  const contrato = carregarOpenApi() as { paths: Record<string, Record<string, unknown>> }
  return Object.entries(contrato.paths)
    .flatMap(([caminho, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${caminho}`))
    .filter((r) => r !== "GET /health")
    .sort()
}

describe("Contrato OpenAPI", () => {
  it("documenta exatamente as rotas que existem no código", () => {
    expect(rotasDoContrato()).toEqual(rotasDoExpress())
  })
})
