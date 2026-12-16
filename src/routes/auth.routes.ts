// ROTAS de autenticação de desenvolvimento (o login real é do core).
import { Router } from "express"
import { authController, autenticar } from "../container"

export const authRoutes = Router()

authRoutes.get("/modo", authController.modoAtual)
authRoutes.post("/dev-token", authController.gerarTokenDev)
authRoutes.get("/eu", autenticar, authController.eu)
