// =================================================================
// MODEL: Pedido de Apadrinhamento (pedido escolar de uma criança)
// -----------------------------------------------------------------
// Como funciona: o padrinho escolhe um pedido, paga o VALOR por Pix e
// a Casa compra o material e entrega à criança.
//
// LGPD: nada identifica a criança. Não existe nome, foto, idade, sexo
// ou escola. O público vê só a obra feita por ela (imagens), tags de
// gostos, um bilhete e a lista do que ela precisa.
// `codigo_crianca_core` liga ao cadastro do core e é de uso INTERNO.
//
//   DISPONIVEL ──Pix gerado──> RESERVADO ──pago──> APADRINHADO ──Casa entregou──> ENTREGUE
//       ^                          │
//       └───Pix venceu/cancelado───┘
//   DISPONIVEL ──admin──> CANCELADO
// =================================================================
import { ImagemResumo } from "./imagem.model"

export const STATUS_APADRINHAMENTO = ["DISPONIVEL", "RESERVADO", "APADRINHADO", "ENTREGUE", "CANCELADO"] as const
export type StatusApadrinhamento = (typeof STATUS_APADRINHAMENTO)[number]

// Abas da tela do cliente: "Disponíveis" e "Já apadrinhados".
export const SITUACOES_LISTA_APADRINHAMENTO = ["disponiveis", "apadrinhados"] as const
export type SituacaoListaApadrinhamento = (typeof SITUACOES_LISTA_APADRINHAMENTO)[number]

export const STATUS_POR_SITUACAO: Record<SituacaoListaApadrinhamento, StatusApadrinhamento[]> = {
  disponiveis: ["DISPONIVEL"],
  apadrinhados: ["APADRINHADO", "ENTREGUE"],
}

export interface ApadrinhamentoPedido {
  id: number
  evento_id: number
  codigo: string
  nome_pedido: string
  produtos_solicitados: string[]
  bilhete: string | null
  valor: number
  status: StatusApadrinhamento
  codigo_crianca_core: string | null
  tags: string[]
  imagens: ImagemResumo[]
  criado_em: Date
  atualizado_em: Date
}

// O que pode ir para o público: tudo, MENOS o vínculo com a criança.
export type ApadrinhamentoPublico = Omit<ApadrinhamentoPedido, "codigo_crianca_core">

export function paraPublico(ap: ApadrinhamentoPedido): ApadrinhamentoPublico {
  const { codigo_crianca_core: _interno, ...publico } = ap
  return publico
}
