// =================================================================
// MODEL: E-mail (fila + histórico)
// =================================================================
export const TIPOS_EMAIL = [
  "PEDIDO_CRIADO",
  "PAGAMENTO_CONFIRMADO",
  "AVISO_EQUIPE",
  "APADRINHAMENTO_ENTREGUE",
  "PAGAMENTO_FORA_DO_PRAZO",
] as const
export type TipoEmail = (typeof TIPOS_EMAIL)[number]

export const STATUS_EMAIL = ["PENDENTE", "ENVIADO", "FALHOU"] as const
export type StatusEmail = (typeof STATUS_EMAIL)[number]

// Conteúdo pronto de um e-mail (o template monta, o enviador envia).
export interface MensagemEmail {
  assunto: string
  html: string
  texto: string
}

export interface EmailEnvio {
  id: number
  pedido_id: number | null
  tipo: TipoEmail
  destinatario: string
  assunto: string
  corpo_html: string
  corpo_texto: string
  status: StatusEmail
  tentativas: number
  ultimo_erro: string | null
  enviado_em: Date | null
  criado_em: Date
}
