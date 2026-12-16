// =================================================================
// ROTAS DO ADMIN — todas exigem login (core) e perfil ADMIN ou COORDENADOR
// -----------------------------------------------------------------
// Seguem o fluxo do Figma: cria o evento (Tipo, Dados) -> cadastra
// produtos ou pedidos escolares -> revisa e publica -> acompanha os
// pedidos -> encerra.
// Ações que mudam situação têm rota própria (PATCH /publicar...) em vez
// de "PATCH status=...", porque cada uma tem regras diferentes.
// =================================================================
import { Router } from "express"
import {
  apadrinhamentoController,
  autenticar,
  bazarItemController,
  eventoController,
  imagemController,
  pedidoController,
  uploadDeImagem,
} from "../container"
import { autorizar } from "../middlewares/auth.middleware"
import { PERFIS_GESTAO_EVENTOS } from "../models/usuario.model"

export const adminRoutes = Router()

// Vale para TODAS as rotas abaixo.
adminRoutes.use(autenticar, autorizar(...PERFIS_GESTAO_EVENTOS))

// ---- Eventos ----
adminRoutes.get("/eventos", eventoController.listar)
adminRoutes.post("/eventos", eventoController.criar)
adminRoutes.get("/eventos/:id", eventoController.buscar)
adminRoutes.patch("/eventos/:id", eventoController.atualizar)
adminRoutes.delete("/eventos/:id", eventoController.remover)
adminRoutes.get("/eventos/:id/revisao", eventoController.revisao)
adminRoutes.patch("/eventos/:id/publicar", eventoController.publicar)
adminRoutes.patch("/eventos/:id/encerrar", eventoController.encerrar)
adminRoutes.patch("/eventos/:id/cancelar", eventoController.cancelar)

// ---- Itens do bazar ----
adminRoutes.get("/eventos/:eventoId/itens", bazarItemController.listarDoEvento)
adminRoutes.post("/eventos/:eventoId/itens", bazarItemController.criar)
adminRoutes.get("/itens/:id", bazarItemController.buscar)
adminRoutes.patch("/itens/:id", bazarItemController.atualizar)
adminRoutes.delete("/itens/:id", bazarItemController.remover)

// ---- Pedidos escolares (apadrinhamento) ----
adminRoutes.get("/eventos/:eventoId/apadrinhamentos", apadrinhamentoController.listarDoEvento)
adminRoutes.post("/eventos/:eventoId/apadrinhamentos", apadrinhamentoController.criar)
adminRoutes.get("/apadrinhamentos/:id", apadrinhamentoController.buscar)
adminRoutes.patch("/apadrinhamentos/:id", apadrinhamentoController.atualizar)
adminRoutes.delete("/apadrinhamentos/:id", apadrinhamentoController.remover)
adminRoutes.patch("/apadrinhamentos/:id/entregar", apadrinhamentoController.entregar)
adminRoutes.patch("/apadrinhamentos/:id/cancelar", apadrinhamentoController.cancelar)

// ---- Imagens (upload multipart, campo "arquivo") ----
adminRoutes.post("/imagens", uploadDeImagem, imagemController.enviar)
adminRoutes.get("/imagens/:id", imagemController.buscar)
adminRoutes.delete("/imagens/:id", imagemController.remover)

// ---- Pedidos (compras e apadrinhamentos) ----
adminRoutes.get("/pedidos", pedidoController.listar)
adminRoutes.get("/pedidos/:id", pedidoController.buscar)
adminRoutes.post("/pedidos/:id/sincronizar", pedidoController.sincronizar)
adminRoutes.patch("/pedidos/:id/confirmar-pagamento", pedidoController.confirmarManualmente)
adminRoutes.patch("/pedidos/:id/cancelar", pedidoController.cancelar)
adminRoutes.patch("/pedidos/:id/retirada", pedidoController.marcarRetirado)
adminRoutes.post("/pedidos/:id/reenviar-email", pedidoController.reenviarConfirmacao)
