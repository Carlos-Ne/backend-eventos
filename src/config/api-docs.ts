// =================================================================
// DOCUMENTAÇÃO (Swagger UI) a partir do contrato docs/openapi.yaml
// -----------------------------------------------------------------
// O contrato OpenAPI 3.1 é a fonte da verdade da API (mesmo padrão do
// backend-csds). GET /docs abre o Swagger; /docs/openapi.json devolve
// o contrato em JSON (o frontend pode gerar tipos a partir dele).
// =================================================================
import fs from "node:fs"
import path from "node:path"
import { Router } from "express"
import swaggerUi from "swagger-ui-express"
import { parse } from "yaml"

export const OPENAPI_PATH = path.resolve(__dirname, "../../docs/openapi.yaml")

export const carregarOpenApi = (): Record<string, unknown> => parse(fs.readFileSync(OPENAPI_PATH, "utf8"))

export const criarRotaDocs = (): Router => {
  const contrato = carregarOpenApi()
  const router = Router()
  router.get("/openapi.json", (_req, res) => {
    res.json(contrato)
  })
  router.use(
    "/",
    swaggerUi.serve,
    swaggerUi.setup(contrato, {
      customSiteTitle: "API do Módulo de Eventos — Casa São Domingos Sávio",
      swaggerOptions: { persistAuthorization: true },
    }),
  )
  return router
}
