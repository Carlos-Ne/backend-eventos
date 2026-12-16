// VALIDATOR: Pedido (formato dos dados).
import { CriarPedidoDTO, FiltrosPedidoDTO, LinhaPedidoDTO } from "../dtos/pedido.dto"
import { TIPOS_EVENTO } from "../models/evento.model"
import { FORMAS_RETIRADA, STATUS_PAGAMENTO } from "../models/pedido.model"
import { ValidacaoError } from "../utils/AppError"
import {
  lerBooleano,
  lerCorpo,
  lerCpf,
  lerEmail,
  lerEnum,
  lerInteiro,
  lerListaEnum,
  lerTelefone,
  lerTexto,
  lerToken,
  proibirCampos,
} from "../utils/validacao"

function lerLinhas(valor: unknown): LinhaPedidoDTO[] | undefined {
  if (valor === undefined || valor === null) return undefined
  if (!Array.isArray(valor) || valor.length === 0) {
    throw new ValidacaoError('O campo "itens" deve ser uma lista com pelo menos 1 item.')
  }
  if (valor.length > 50) throw new ValidacaoError("Máximo de 50 itens por pedido.")
  return valor.map((linha, i) => {
    const l = lerCorpo(linha)
    return {
      item_id: lerInteiro(l.item_id, `itens[${i}].item_id`, { obrigatorio: true, min: 1 })!,
      quantidade: lerInteiro(l.quantidade ?? 1, `itens[${i}].quantidade`, { obrigatorio: true, min: 1, max: 99 })!,
    }
  })
}

export function validarCriarPedido(body: unknown): CriarPedidoDTO {
  const c = lerCorpo(body)
  proibirCampos(
    c,
    ["valor_total", "status_pagamento", "txid", "codigo_pix", "qr_code", "local_retirada", "gateway"],
    "esse dado é calculado pelo sistema.",
  )

  const dto: CriarPedidoDTO = {
    tipo_pedido: lerEnum(c.tipo_pedido, "tipo_pedido", TIPOS_EVENTO, { obrigatorio: true })!,
    evento_id: lerInteiro(c.evento_id, "evento_id", { obrigatorio: true, min: 1 })!,
    nome_completo: lerTexto(c.nome_completo, "nome_completo", { obrigatorio: true, min: 5, max: 120 })!,
    email: lerEmail(c.email),
    telefone: lerTelefone(c.telefone),
    cpf: lerCpf(c.cpf),
    forma_retirada: lerEnum(c.forma_retirada ?? "RETIRADA_LOCAL", "forma_retirada", FORMAS_RETIRADA)!,
    endereco_entrega: lerTexto(c.endereco_entrega, "endereco_entrega", { min: 10, max: 300 }) ?? undefined,
    itens: lerLinhas(c.itens),
    carrinho_token: c.carrinho_token === undefined ? undefined : lerToken(c.carrinho_token, "carrinho_token"),
    apadrinhamento_pedido_id:
      lerInteiro(c.apadrinhamento_pedido_id, "apadrinhamento_pedido_id", { min: 1 }) ?? undefined,
  }

  // O nome precisa ter nome e sobrenome (o Asaas e a retirada pedem nome completo).
  if (dto.nome_completo.split(" ").length < 2) {
    throw new ValidacaoError("Informe nome e sobrenome.")
  }

  // Combinações de campos (ainda é formato: não depende do banco).
  if (dto.tipo_pedido === "BAZAR") {
    if (dto.apadrinhamento_pedido_id) throw new ValidacaoError('Pedido do BAZAR não usa "apadrinhamento_pedido_id".')
    if (!dto.itens === !dto.carrinho_token) {
      throw new ValidacaoError('No BAZAR, envie "itens" (comprar agora) OU "carrinho_token" (finalizar o carrinho).')
    }
  } else {
    if (!dto.apadrinhamento_pedido_id) throw new ValidacaoError('Informe o "apadrinhamento_pedido_id".')
    if (dto.itens || dto.carrinho_token) {
      throw new ValidacaoError('Apadrinhamento não usa "itens" nem "carrinho_token".')
    }
  }
  return dto
}

// Admin: ?evento_id=1&tipo_pedido=BAZAR&status_pagamento=PAGO,PENDENTE&busca=maria&retirado=false
export function validarFiltrosPedido(query: Record<string, unknown>): FiltrosPedidoDTO {
  return {
    evento_id: lerInteiro(query.evento_id, "evento_id", { min: 1 }) ?? undefined,
    tipo_pedido: lerEnum(query.tipo_pedido, "tipo_pedido", TIPOS_EVENTO),
    status_pagamento: lerListaEnum(query.status_pagamento, "status_pagamento", STATUS_PAGAMENTO),
    busca: lerTexto(query.busca, "busca", { max: 120 }) ?? undefined,
    retirado: lerBooleano(query.retirado, "retirado"),
  }
}
