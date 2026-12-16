// =================================================================
// Pequenos contratos compartilhados entre os services
// -----------------------------------------------------------------
// "I" do SOLID (Segregação de Interface): quando um service precisa de
// UMA coisa de outro, ele depende de uma interface com só essa coisa,
// e não do outro service inteiro. Isso também evita "dependência
// circular" (A precisa de B, que precisa de A).
// =================================================================

// Função que devolve "agora". Em produção é () => new Date(). Nos
// testes passamos uma data fixa, para o resultado ser sempre o mesmo.
export type Relogio = () => Date

// Quem salva item/evento/pedido escolar precisa saber se as imagens existem.
export interface VerificadorDeImagens {
  garantirQueExistem(ids: number[]): Promise<void>
}

// O EventoService, ao cancelar um evento, cancela os pedidos pendentes.
export interface CanceladorDePedidosDoEvento {
  cancelarPendentesDoEvento(evento_id: number): Promise<number>
}

// O PedidoService avisa "aconteceu isso"; quem decide o e-mail é o NotificacaoService.
export interface NotificadorDePedidos {
  pedidoCriado(pedido_id: number): Promise<void>
  pagamentoConfirmado(pedido_id: number): Promise<void>
  pagamentoForaDoPrazo(pedido_id: number): Promise<void>
}

export interface NotificadorDeApadrinhamento {
  apadrinhamentoEntregue(apadrinhamento_pedido_id: number): Promise<void>
}
