// ROTA DO WEBHOOK do Asaas (cadastre no painel: <API_PUBLIC_URL>/webhooks/asaas).
import { Router } from "express"
import { webhookController } from "../container"

export const webhooksRoutes = Router()

webhooksRoutes.post("/asaas", webhookController.asaas)
