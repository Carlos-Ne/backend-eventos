// =================================================================
// ROTAS PÚBLICAS de eventos (o que o cliente vê). Só leitura.
//   GET /eventos                              "Eventos abertos"
//   GET /eventos/:id                          detalhe + resumo
//   GET /eventos/:eventoId/itens              vitrine do bazar
//   GET /eventos/:eventoId/apadrinhamentos    pedidos escolares
// =================================================================
import { Router } from "express"
import { apadrinhamentoController, bazarItemController, eventoController } from "../container"

export const eventosRoutes = Router()

eventosRoutes.get("/", eventoController.listarPublicos)
eventosRoutes.get("/:id", eventoController.buscarPublico)
eventosRoutes.get("/:eventoId/itens", bazarItemController.listarPublicosDoEvento)
eventosRoutes.get("/:eventoId/apadrinhamentos", apadrinhamentoController.listarPublicosDoEvento)
