// ROTAS PÚBLICAS de pedidos escolares (sem dados que identifiquem a criança).
import { Router } from "express"
import { apadrinhamentoController } from "../container"

export const apadrinhamentosRoutes = Router()

apadrinhamentosRoutes.get("/:id", apadrinhamentoController.buscarPublico)
