// =================================================================
// LIMITE DE REQUISIÇÕES (contra robôs e abuso) — igual ao core
// =================================================================
import { NextFunction, Request, Response } from "express"
import { rateLimit } from "express-rate-limit"

const mensagem = { status: "error", message: "Muitas tentativas. Aguarde alguns minutos e tente novamente." }

export function criarLimite(ativo: boolean, maximo: number, minutos = 15) {
  if (!ativo) return (_req: Request, _res: Response, next: NextFunction) => next()
  return rateLimit({
    windowMs: minutos * 60_000,
    limit: maximo,
    standardHeaders: true,
    legacyHeaders: false,
    message: mensagem,
  })
}
