// =================================================================
// VERIFICADOR DO CORE (produção / integração)
// -----------------------------------------------------------------
// Como o core funciona (backend-csds, src/lib/jwt.ts): o token leva só
// o id do usuário ("sub") e o da sessão ("sid"). O perfil (role) e se o
// usuário está ativo ficam no banco do core e são lidos a cada pedido.
//
// Então fazemos em dois passos:
//   1. Conferimos a assinatura com o MESMO JWT_SECRET do core
//      (token falso ou vencido nem sai daqui).
//   2. Perguntamos ao core quem é: GET {CORE_API_URL}/auth/me.
//      Assim, usuário desativado ou que fez logout perde acesso na hora.
// O resultado fica 60 segundos em memória para não chamar o core a
// cada clique.
// =================================================================
import jwt from "jsonwebtoken"
import { PERFIS, Perfil, UsuarioAutenticado } from "../../models/usuario.model"
import { NaoAutenticadoError, ServicoExternoError } from "../../utils/AppError"
import { IVerificadorDeToken } from "./auth.gateway"

interface ConfigCore {
  jwtSecret: string
  issuer: string
  audience: string
  coreApiUrl: string
}

// Formato de GET /auth/me no core (schema "Perfil" do openapi.yaml dele).
interface PerfilCore {
  id: string
  nome: string
  email: string
  role: string
  ativo: boolean
}

const CACHE_MS = 60_000

export class CoreVerificador implements IVerificadorDeToken {
  private readonly cache = new Map<string, { usuario: UsuarioAutenticado; ate: number }>()

  constructor(private readonly config: ConfigCore) {}

  async verificar(token: string): Promise<UsuarioAutenticado> {
    // Passo 1: assinatura, emissor, público e validade.
    try {
      jwt.verify(token, this.config.jwtSecret, {
        algorithms: ["HS256"],
        issuer: this.config.issuer,
        audience: this.config.audience,
      })
    } catch {
      throw new NaoAutenticadoError()
    }

    const guardado = this.cache.get(token)
    if (guardado && guardado.ate > Date.now()) return guardado.usuario

    // Passo 2: o core confirma quem é e se continua ativo.
    let resposta: Response
    try {
      resposta = await fetch(`${this.config.coreApiUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(8_000),
      })
    } catch {
      throw new ServicoExternoError("Não foi possível confirmar o login no sistema principal agora.")
    }
    if (resposta.status === 401 || resposta.status === 403) throw new NaoAutenticadoError()
    if (!resposta.ok) throw new ServicoExternoError("O sistema principal não respondeu como esperado.")

    const perfil = (await resposta.json()) as PerfilCore
    if (!perfil.ativo || !PERFIS.includes(perfil.role as Perfil)) throw new NaoAutenticadoError()

    const usuario: UsuarioAutenticado = {
      id: perfil.id,
      nome: perfil.nome,
      email: perfil.email,
      perfil: perfil.role as Perfil,
    }
    this.cache.set(token, { usuario, ate: Date.now() + CACHE_MS })
    if (this.cache.size > 1000) this.cache.clear() // evita crescer sem limite
    return usuario
  }
}
