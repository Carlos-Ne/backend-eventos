// VALIDATOR: Carrinho.
import { AdicionarItemCarrinhoDTO, AtualizarItemCarrinhoDTO } from "../dtos/carrinho.dto"
import { ValidacaoError } from "../utils/AppError"
import { lerBooleano, lerCorpo, lerInteiro } from "../utils/validacao"

export function validarAdicionarItemCarrinho(body: unknown): AdicionarItemCarrinhoDTO {
  const c = lerCorpo(body)
  return {
    item_id: lerInteiro(c.item_id, "item_id", { obrigatorio: true, min: 1 })!,
    quantidade: lerInteiro(c.quantidade ?? 1, "quantidade", { obrigatorio: true, min: 1, max: 99 })!,
  }
}

export function validarAtualizarItemCarrinho(body: unknown): AtualizarItemCarrinhoDTO {
  const c = lerCorpo(body)
  const dto: AtualizarItemCarrinhoDTO = {
    quantidade: lerInteiro(c.quantidade, "quantidade", { min: 1, max: 99 }) ?? undefined,
    selecionado: lerBooleano(c.selecionado, "selecionado"),
  }
  if (dto.quantidade === undefined && dto.selecionado === undefined) {
    throw new ValidacaoError('Envie "quantidade" e/ou "selecionado".')
  }
  return dto
}

// PATCH /carrinhos/:token/selecao  { "selecionado": true }  ("Selecionar todos")
export function validarSelecaoCarrinho(body: unknown): boolean {
  return lerBooleano(lerCorpo(body).selecionado, "selecionado", { obrigatorio: true })!
}
