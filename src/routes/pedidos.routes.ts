// =================================================================
// ROTAS PÚBLICAS de pedidos (identificados pelo TOKEN, nunca pelo id)
//   POST /pedidos                               cria o pedido e o Pix
//   GET  /pedidos/:token                        tela de pagamento/confirmação
//   POST /pedidos/:token/verificar-pagamento    "Já paguei, verificar"
//   POST /pedidos/:token/simular-pagamento      só em teste (simulador/sandbox)
// =================================================================
import { Router } from "express"
import { env } from "../config/env"
import { pedidoController } from "../container"
import { criarLimite } from "../middlewares/limite.middleware"

export const pedidosRoutes = Router()

// Até 20 pedidos a cada 15 minutos por IP (contra robôs que reservam estoque).
pedidosRoutes.post("/", criarLimite(env.limitarRequisicoes, 20), pedidoController.criar)
pedidosRoutes.get("/:token", pedidoController.buscarPublico)
pedidosRoutes.post(
  "/:token/verificar-pagamento",
  criarLimite(env.limitarRequisicoes, 60),
  pedidoController.verificarPagamento,
)
pedidosRoutes.post("/:token/simular-pagamento", pedidoController.simularPagamento)
