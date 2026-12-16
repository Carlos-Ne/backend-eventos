// =================================================================
// CONTROLLER: Autenticação de DESENVOLVIMENTO
// -----------------------------------------------------------------
// O login de verdade é do core. Estas rotas só existem para testar o
// painel admin sem o core:
//   GET  /auth/modo       -> "core" ou "local" (o front decide a tela)
//   POST /auth/dev-token  -> gera um token de teste (só AUTH_MODO=local)
//   GET  /auth/eu         -> quem sou eu (com qualquer modo)
// =================================================================
import { Request, Response } from "express"
import { LocalVerificador } from "../gateways/auth/local.verificador"
import { PERFIS } from "../models/usuario.model"
import { RegraNegocioError } from "../utils/AppError"
import { lerCorpo, lerEnum, lerTexto } from "../utils/validacao"

export class AuthController {
  constructor(
    private readonly modo: "core" | "local",
    private readonly local: LocalVerificador | null,
  ) {}

  modoAtual = (_req: Request, res: Response) => {
    res.json({ modo: this.modo })
  }

  gerarTokenDev = (req: Request, res: Response) => {
    if (this.modo !== "local" || !this.local) {
      throw new RegraNegocioError("Tokens de teste só existem com AUTH_MODO=local. Faça login pelo sistema principal.")
    }
    const c = lerCorpo(req.body ?? {})
    const perfil = lerEnum(c.perfil ?? "ADMIN", "perfil", PERFIS)!
    const nome = lerTexto(c.nome, "nome", { max: 60 }) ?? `Teste ${perfil}`
    res.status(201).json({ token: this.local.emitir(perfil, nome), perfil, nome, expira_em_horas: 8 })
  }

  eu = (req: Request, res: Response) => {
    res.json(req.usuario)
  }
}
