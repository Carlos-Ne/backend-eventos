// =================================================================
// MIDDLEWARES DE AUTENTICAÇÃO E PERMISSÃO
// -----------------------------------------------------------------
// autenticar: lê "Authorization: Bearer <token>" e pergunta ao
//             verificador (core ou local) quem é o usuário.
// autorizar:  confere o perfil. Regra da equipe: ADMIN e COORDENADOR
//             gerem eventos; PROFESSOR não.
// Mesmo comportamento do backend-csds (authenticateUser / authorizeRoles).
// =================================================================
import { NextFunction, Request, Response } from "express"
import { IVerificadorDeToken } from "../gateways/auth/auth.gateway"
import { Perfil } from "../models/usuario.model"
import { NaoAutenticadoError, SemPermissaoError } from "../utils/AppError"

export function criarAutenticacao(verificador: IVerificadorDeToken) {
  return async function autenticar(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const cabecalho = req.headers.authorization
    if (!cabecalho) throw new NaoAutenticadoError("Cabeçalho de autorização ausente.")

    const [esquema, token, ...sobra] = cabecalho.split(" ")
    if (esquema !== "Bearer" || !token || sobra.length > 0) {
      throw new NaoAutenticadoError("Formato de autorização inválido. Use 'Bearer <token>'.")
    }

    req.usuario = await verificador.verificar(token)
    next()
  }
}

export function autorizar(...perfis: readonly Perfil[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.usuario) throw new NaoAutenticadoError("Usuário não autenticado.")
    if (!perfis.includes(req.usuario.perfil)) {
      throw new SemPermissaoError("Só administração e coordenação podem gerenciar eventos.")
    }
    next()
  }
}
