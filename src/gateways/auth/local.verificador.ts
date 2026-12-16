// =================================================================
// VERIFICADOR LOCAL (desenvolvimento, sem o core)
// -----------------------------------------------------------------
// Emite e confere tokens de TESTE com o mesmo formato do core
// (HS256, issuer "backend-csds", audience "frontend-csds"), mais um
// campo "perfil", já que aqui não há banco de usuários para consultar.
// Em produção a API recusa AUTH_MODO=local (ver config/env.ts).
// =================================================================
import jwt from "jsonwebtoken"
import { PERFIS, Perfil, UsuarioAutenticado } from "../../models/usuario.model"
import { NaoAutenticadoError } from "../../utils/AppError"
import { IVerificadorDeToken } from "./auth.gateway"

interface ConfigJwt {
  jwtSecret: string
  issuer: string
  audience: string
}

export class LocalVerificador implements IVerificadorDeToken {
  constructor(private readonly config: ConfigJwt) {}

  async verificar(token: string): Promise<UsuarioAutenticado> {
    try {
      const dados = jwt.verify(token, this.config.jwtSecret, {
        algorithms: ["HS256"], // bloqueia "alg: none" e troca de algoritmo
        issuer: this.config.issuer,
        audience: this.config.audience,
      })
      if (typeof dados === "string" || !dados.sub || !PERFIS.includes(dados.perfil)) throw new Error()
      return { id: dados.sub, nome: dados.nome, email: dados.email, perfil: dados.perfil as Perfil }
    } catch {
      throw new NaoAutenticadoError()
    }
  }

  // Gera um token de teste válido por 8 horas.
  emitir(perfil: Perfil, nome = "Usuário de teste"): string {
    return jwt.sign({ perfil, nome, email: `${perfil.toLowerCase()}@teste.local` }, this.config.jwtSecret, {
      subject: `dev-${perfil.toLowerCase()}`,
      algorithm: "HS256",
      issuer: this.config.issuer,
      audience: this.config.audience,
      expiresIn: "8h",
    })
  }
}
