// ROTAS PÚBLICAS de itens do bazar (página do anúncio com carrossel).
import { Router } from "express"
import { bazarItemController } from "../container"

export const itensRoutes = Router()

itensRoutes.get("/:id", bazarItemController.buscarPublico)
