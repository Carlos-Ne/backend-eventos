// =================================================================
// ROTAS — junta tudo
// -----------------------------------------------------------------
// Públicas (cliente): /eventos, /itens, /apadrinhamentos, /carrinhos, /pedidos
// Admin (login):      /admin/...
// Integração:         /webhooks/asaas
// Desenvolvimento:    /auth/...
// =================================================================
import { Router } from "express"
import { adminRoutes } from "./admin.routes"
import { apadrinhamentosRoutes } from "./apadrinhamentos.routes"
import { authRoutes } from "./auth.routes"
import { carrinhosRoutes } from "./carrinhos.routes"
import { eventosRoutes } from "./eventos.routes"
import { itensRoutes } from "./itens.routes"
import { pedidosRoutes } from "./pedidos.routes"
import { webhooksRoutes } from "./webhooks.routes"

export const routes = Router()

routes.use("/eventos", eventosRoutes)
routes.use("/itens", itensRoutes)
routes.use("/apadrinhamentos", apadrinhamentosRoutes)
routes.use("/carrinhos", carrinhosRoutes)
routes.use("/pedidos", pedidosRoutes)
routes.use("/webhooks", webhooksRoutes)
routes.use("/auth", authRoutes)
routes.use("/admin", adminRoutes)

export default routes
