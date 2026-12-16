// =================================================================
// ERROS DA APLICAÇÃO
// -----------------------------------------------------------------
// As camadas de dentro (validators, services) só LANÇAM um erro.
// Quem monta a resposta HTTP é o error.middleware, num lugar só.
// O corpo é sempre { "status": "error", "message": "..." }, igual ao
// backend-csds (core), para o frontend tratar todos do mesmo jeito.
//
//   400 ValidacaoError       dado em formato errado
//   401 NaoAutenticadoError  sem token ou token inválido
//   403 SemPermissaoError    perfil sem acesso
//   404 NaoEncontradoError   registro não existe (ou não é público)
//   409 ConflitoError        alguém mudou o dado antes (estoque, reserva)
//   422 RegraNegocioError    formato certo, mas a regra não permite
//   502 ServicoExternoError  Asaas ou outro serviço externo falhou
// =================================================================
export class AppError extends Error {
  public readonly statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.statusCode = statusCode
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

export class ValidacaoError extends AppError {
  constructor(message: string) {
    super(message, 400)
  }
}

export class NaoAutenticadoError extends AppError {
  constructor(message = "Token de autenticação inválido ou expirado.") {
    super(message, 401)
  }
}

export class SemPermissaoError extends AppError {
  constructor(message = "Você não possui permissão para acessar este recurso.") {
    super(message, 403)
  }
}

export class NaoEncontradoError extends AppError {
  // Ex.: new NaoEncontradoError("Evento") -> "Evento não encontrado."
  constructor(recurso: string, feminino = false) {
    super(`${recurso} não encontrad${feminino ? "a" : "o"}.`, 404)
  }
}

export class ConflitoError extends AppError {
  constructor(message: string) {
    super(message, 409)
  }
}

export class RegraNegocioError extends AppError {
  constructor(message: string) {
    super(message, 422)
  }
}

export class ServicoExternoError extends AppError {
  constructor(message: string) {
    super(message, 502)
  }
}
