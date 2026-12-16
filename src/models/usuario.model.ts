// =================================================================
// MODEL: Usuário autenticado
// -----------------------------------------------------------------
// Este módulo NÃO tem cadastro de usuário: quem faz login é o core
// (backend-csds). Aqui só representamos quem está chamando a API.
// Os perfis são os mesmos do core.
// =================================================================
export const PERFIS = ["ADMIN", "COORDENADOR", "PROFESSOR"] as const
export type Perfil = (typeof PERFIS)[number]

// Regra combinada com a equipe: só administração e coordenação gerem eventos.
export const PERFIS_GESTAO_EVENTOS: readonly Perfil[] = ["ADMIN", "COORDENADOR"]

export interface UsuarioAutenticado {
  id: string
  nome?: string
  email?: string
  perfil: Perfil
}
