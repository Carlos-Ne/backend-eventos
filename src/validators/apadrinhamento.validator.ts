// VALIDATOR: Pedido de Apadrinhamento (formato dos dados).
import {
  AtualizarApadrinhamentoDTO,
  CriarApadrinhamentoDTO,
  FiltrosApadrinhamentoDTO,
} from "../dtos/apadrinhamento.dto"
import {
  SITUACOES_LISTA_APADRINHAMENTO,
  STATUS_APADRINHAMENTO,
  STATUS_POR_SITUACAO,
} from "../models/apadrinhamento.model"
import {
  exigirAlgumCampo,
  lerCorpo,
  lerInteiro,
  lerListaEnum,
  lerListaIds,
  lerListaTexto,
  lerOpcao,
  lerTags,
  lerTexto,
  proibirCampos,
} from "../utils/validacao"

const VALOR_MAXIMO = 500_000 // R$ 5.000,00

export function validarCriarApadrinhamento(body: unknown): CriarApadrinhamentoDTO {
  const c = lerCorpo(body)
  proibirCampos(c, ["codigo", "status", "evento_id"], "esses campos são definidos pelo sistema.")
  // LGPD: recusa campos que identificariam a criança, se alguém tentar mandar.
  proibirCampos(
    c,
    ["nome_crianca", "foto_crianca", "idade", "sexo", "escola"],
    "dados da criança não são aceitos (LGPD).",
  )

  return {
    nome_pedido: lerTexto(c.nome_pedido, "nome_pedido", { obrigatorio: true, min: 3, max: 120 })!,
    produtos_solicitados: lerListaTexto(c.produtos_solicitados, "produtos_solicitados", {
      obrigatorio: true,
      minItens: 1,
      maxItens: 30,
      maxCaracteres: 120,
    })!,
    valor: lerInteiro(c.valor, "valor", { obrigatorio: true, min: 1, max: VALOR_MAXIMO })!,
    bilhete: lerTexto(c.bilhete, "bilhete", { max: 500, aceitaNulo: true }),
    tags: lerTags(c.tags),
    imagem_ids: lerListaIds(c.imagem_ids, "imagem_ids", { maxItens: 6 }),
    codigo_crianca_core: lerTexto(c.codigo_crianca_core, "codigo_crianca_core", { max: 64, aceitaNulo: true }),
  }
}

export function validarAtualizarApadrinhamento(body: unknown): AtualizarApadrinhamentoDTO {
  const c = lerCorpo(body)
  proibirCampos(c, ["codigo", "evento_id"], "esses campos não mudam.")
  proibirCampos(c, ["status"], "use /entregar ou /cancelar.")

  const dto: AtualizarApadrinhamentoDTO = {
    nome_pedido: lerTexto(c.nome_pedido, "nome_pedido", { min: 3, max: 120 }) ?? undefined,
    produtos_solicitados: lerListaTexto(c.produtos_solicitados, "produtos_solicitados", {
      minItens: 1,
      maxItens: 30,
      maxCaracteres: 120,
    }),
    valor: lerInteiro(c.valor, "valor", { min: 1, max: VALOR_MAXIMO }) ?? undefined,
    bilhete: lerTexto(c.bilhete, "bilhete", { max: 500, aceitaNulo: true }),
    tags: lerTags(c.tags),
    imagem_ids: lerListaIds(c.imagem_ids, "imagem_ids", { maxItens: 6 }),
    codigo_crianca_core: lerTexto(c.codigo_crianca_core, "codigo_crianca_core", { max: 64, aceitaNulo: true }),
  }
  exigirAlgumCampo(dto)
  return dto
}

// Público: ?situacao=disponiveis|apadrinhados&busca=desenho
export function validarFiltrosApadrinhamentoPublico(query: Record<string, unknown>): FiltrosApadrinhamentoDTO {
  const situacao = lerOpcao(query.situacao, "situacao", SITUACOES_LISTA_APADRINHAMENTO) ?? "disponiveis"
  return {
    status: STATUS_POR_SITUACAO[situacao],
    busca: lerTexto(query.busca, "busca", { max: 40 })?.replace(/^#/, "") ?? undefined,
  }
}

// Admin: ?status=DISPONIVEL,RESERVADO&busca=AP-001
export function validarFiltrosApadrinhamentoAdmin(query: Record<string, unknown>): FiltrosApadrinhamentoDTO {
  return {
    status: lerListaEnum(query.status, "status", STATUS_APADRINHAMENTO),
    busca: lerTexto(query.busca, "busca", { max: 40 })?.replace(/^#/, "") ?? undefined,
  }
}
