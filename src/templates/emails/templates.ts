// =================================================================
// TEMPLATES DOS E-MAILS
// -----------------------------------------------------------------
// Funções "puras": recebem os dados e devolvem { assunto, html, texto }.
// Não acessam banco nem enviam nada (isso é do NotificacaoService).
// A versão "texto" serve para quem lê e-mail sem HTML e evita spam.
//
// LGPD: nenhum e-mail de apadrinhamento cita dados da criança. Só o
// código do pedido escolar (AP-001), o nome do pedido e os produtos.
// =================================================================
import { ApadrinhamentoPedido } from "../../models/apadrinhamento.model"
import { MensagemEmail } from "../../models/email.model"
import { Evento } from "../../models/evento.model"
import { Pedido, codigoPedido } from "../../models/pedido.model"
import { formatarDataHora } from "../../utils/datas"
import { formatarReais } from "../../utils/dinheiro"
import { botao, caixa, COR, esc, layout, tabela } from "./layout"

export interface ContextoEmailPedido {
  pedido: Pedido
  evento: Evento
  apadrinhamento: ApadrinhamentoPedido | null
  linkPedido: string // página de pagamento/acompanhamento no frontend
}

function primeiroNome(nome: string): string {
  return nome.split(" ")[0]
}

function linhasDoPedido(c: ContextoEmailPedido): [string, string][] {
  if (c.apadrinhamento) {
    return [
      [
        `Apadrinhamento ${esc(c.apadrinhamento.codigo)} · ${esc(c.apadrinhamento.nome_pedido)}`,
        formatarReais(c.pedido.valor_total),
      ],
    ]
  }
  return c.pedido.itens.map((i) => [
    `${i.quantidade}× ${esc(i.nome_item_snapshot)}`,
    formatarReais(i.preco_unitario * i.quantidade),
  ])
}

function textoDoPedido(c: ContextoEmailPedido): string {
  if (c.apadrinhamento) return `- Apadrinhamento ${c.apadrinhamento.codigo} (${c.apadrinhamento.nome_pedido})`
  return c.pedido.itens
    .map((i) => `- ${i.quantidade}x ${i.nome_item_snapshot}: ${formatarReais(i.preco_unitario * i.quantidade)}`)
    .join("\n")
}

// ---------------------------------------------------------------
// 1) Pedido criado: Pix para pagar
// ---------------------------------------------------------------
export function emailPedidoCriado(c: ContextoEmailPedido): MensagemEmail {
  const codigo = codigoPedido(c.pedido.id)
  const prazo = c.pedido.expira_em ? formatarDataHora(c.pedido.expira_em) : ""
  const assunto = `Pedido ${codigo}: pague com Pix até ${prazo}`
  const html = layout(
    "Recebemos seu pedido!",
    `<p>Olá, ${esc(primeiroNome(c.pedido.nome_completo))}! Obrigado por ajudar a Casa no evento <b>${esc(c.evento.nome_evento)}</b>.</p>
     <p>Seu pedido <b>${codigo}</b> está reservado até <b>${prazo}</b>. Depois disso, ele é cancelado automaticamente.</p>
     ${caixa(tabela(linhasDoPedido(c), ["Total", formatarReais(c.pedido.valor_total)]))}
     <p style="margin-bottom:6px"><b>Pix copia e cola:</b></p>
     <div style="font:12px monospace;word-break:break-all;background:${COR.fundo};border:1px dashed ${COR.borda};border-radius:10px;padding:12px">${esc(c.pedido.codigo_pix)}</div>
     <p style="margin:22px 0">${botao("Ver QR Code e acompanhar", c.linkPedido)}</p>`,
  )
  const texto = `Recebemos seu pedido ${codigo} (${c.evento.nome_evento}).
Pague até ${prazo}, senão ele é cancelado.

${textoDoPedido(c)}
Total: ${formatarReais(c.pedido.valor_total)}

Pix copia e cola:
${c.pedido.codigo_pix}

Acompanhe: ${c.linkPedido}`
  return { assunto, html, texto }
}

// ---------------------------------------------------------------
// 2) Pagamento confirmado (bazar): ONDE e COMO retirar
// ---------------------------------------------------------------
export function emailPagamentoConfirmadoBazar(c: ContextoEmailPedido): MensagemEmail {
  const codigo = codigoPedido(c.pedido.id)
  const local = c.pedido.local_retirada ?? c.evento.local_retirada ?? "Casa São Domingos Sávio"
  const instrucoes = c.evento.instrucoes_retirada
  const assunto = `Pagamento confirmado! Retire seu pedido ${codigo}`
  const html = layout(
    "Pagamento confirmado!",
    `<p>Olá, ${esc(primeiroNome(c.pedido.nome_completo))}! Recebemos seu Pix. Muito obrigado por apoiar a Casa São Domingos Sávio.</p>
     ${caixa(tabela(linhasDoPedido(c), ["Total pago", formatarReais(c.pedido.valor_total)]))}
     ${caixa(
       `<div style="font-weight:800;color:${COR.azul};margin-bottom:6px">Como retirar seus itens</div>
        <div><b>Forma:</b> retirada na Casa</div>
        <div><b>Local:</b> ${esc(local)}</div>
        ${instrucoes ? `<div><b>Quando e o que levar:</b> ${esc(instrucoes)}</div>` : ""}
        <div style="margin-top:8px">Apresente o código <b style="font-size:17px">${codigo}</b> e um documento com foto no nome de <b>${esc(c.pedido.nome_completo)}</b>.</div>`,
       COR.verdeClaro,
     )}
     <p style="margin:22px 0">${botao("Ver meu pedido", c.linkPedido)}</p>`,
  )
  const texto = `Pagamento confirmado! Pedido ${codigo}.

${textoDoPedido(c)}
Total pago: ${formatarReais(c.pedido.valor_total)}

COMO RETIRAR
Local: ${local}
${instrucoes ? `Quando e o que levar: ${instrucoes}\n` : ""}Apresente o código ${codigo} e um documento com foto no nome de ${c.pedido.nome_completo}.

Pedido: ${c.linkPedido}`
  return { assunto, html, texto }
}

// ---------------------------------------------------------------
// 3) Pagamento confirmado (apadrinhamento): a Casa compra e entrega
// ---------------------------------------------------------------
export function emailPagamentoConfirmadoApadrinhamento(c: ContextoEmailPedido): MensagemEmail {
  const ap = c.apadrinhamento!
  const assunto = `Obrigado por apadrinhar o pedido ${ap.codigo}!`
  const produtos = ap.produtos_solicitados.map((p) => `<li>${esc(p)}</li>`).join("")
  const html = layout(
    "Apadrinhamento confirmado!",
    `<p>Olá, ${esc(primeiroNome(c.pedido.nome_completo))}! Recebemos sua contribuição para o evento <b>${esc(c.evento.nome_evento)}</b>.</p>
     ${caixa(tabela([[`Pedido escolar ${esc(ap.codigo)} · ${esc(ap.nome_pedido)}`, formatarReais(c.pedido.valor_total)]]))}
     ${caixa(
       `<div style="font-weight:800;color:${COR.azul};margin-bottom:6px">E agora?</div>
        <div>A equipe da Casa vai comprar o material abaixo e entregar à criança. Você não precisa levar nada.</div>
        <ul style="margin:8px 0 0 18px;padding:0">${produtos}</ul>
        <div style="margin-top:8px">Avisaremos por e-mail quando a entrega for feita.</div>`,
       COR.verdeClaro,
     )}
     <p style="color:${COR.secundario};font-size:13px">Para proteger a criança (LGPD), não divulgamos nenhum dado que a identifique.</p>
     <p style="margin:22px 0">${botao("Ver meu apadrinhamento", c.linkPedido)}</p>`,
  )
  const texto = `Apadrinhamento confirmado! Pedido escolar ${ap.codigo} (${ap.nome_pedido}).
Valor: ${formatarReais(c.pedido.valor_total)}

A equipe da Casa vai comprar e entregar:
${ap.produtos_solicitados.map((p) => `- ${p}`).join("\n")}

Avisaremos por e-mail quando a entrega for feita.
${c.linkPedido}`
  return { assunto, html, texto }
}

// ---------------------------------------------------------------
// 4) Aviso para a equipe da Casa: novo pedido pago
// ---------------------------------------------------------------
export function emailAvisoEquipe(c: ContextoEmailPedido): MensagemEmail {
  const codigo = codigoPedido(c.pedido.id)
  const oQue = c.apadrinhamento ? `apadrinhamento ${c.apadrinhamento.codigo}` : "compra no bazar"
  const assunto = `[Eventos] ${codigo} pago — ${oQue}`
  const html = layout(
    `Novo pedido pago: ${codigo}`,
    `<p>Evento: <b>${esc(c.evento.nome_evento)}</b></p>
     ${caixa(tabela(linhasDoPedido(c), ["Total", formatarReais(c.pedido.valor_total)]))}
     ${caixa(`<b>Comprador:</b> ${esc(c.pedido.nome_completo)}<br><b>E-mail:</b> ${esc(c.pedido.email)}<br><b>Telefone:</b> ${esc(c.pedido.telefone)}`)}
     <p>${c.apadrinhamento ? "Providenciar a compra do material e marcar como ENTREGUE no painel." : "Separar os itens para retirada e marcar como RETIRADO no painel."}</p>`,
  )
  const texto = `Novo pedido pago: ${codigo} (${oQue})
Evento: ${c.evento.nome_evento}
${textoDoPedido(c)}
Total: ${formatarReais(c.pedido.valor_total)}
Comprador: ${c.pedido.nome_completo} · ${c.pedido.email} · ${c.pedido.telefone}`
  return { assunto, html, texto }
}

// ---------------------------------------------------------------
// 5) Apadrinhamento entregue
// ---------------------------------------------------------------
export function emailApadrinhamentoEntregue(c: ContextoEmailPedido): MensagemEmail {
  const ap = c.apadrinhamento!
  const assunto = `O material do pedido ${ap.codigo} foi entregue!`
  const html = layout(
    "Entrega realizada!",
    `<p>Olá, ${esc(primeiroNome(c.pedido.nome_completo))}! O material do pedido escolar <b>${esc(ap.codigo)} · ${esc(ap.nome_pedido)}</b> já foi entregue à criança.</p>
     <p>Muito obrigado por fazer parte dessa história. 💚</p>`,
  )
  const texto = `O material do pedido escolar ${ap.codigo} (${ap.nome_pedido}) foi entregue à criança. Muito obrigado!`
  return { assunto, html, texto }
}

// ---------------------------------------------------------------
// 6) Para a equipe: Pix pago DEPOIS de o pedido expirar e sem estoque
// ---------------------------------------------------------------
export function emailPagamentoForaDoPrazo(c: ContextoEmailPedido): MensagemEmail {
  const codigo = codigoPedido(c.pedido.id)
  const assunto = `[Eventos] ATENÇÃO: ${codigo} pago após expirar — verificar estorno`
  const html = layout(
    `Pagamento fora do prazo: ${codigo}`,
    `<p>O Pix do pedido <b>${codigo}</b> foi pago depois de o pedido expirar, e o item (ou pedido escolar) já não estava disponível.</p>
     ${caixa(`<b>Comprador:</b> ${esc(c.pedido.nome_completo)}<br><b>E-mail:</b> ${esc(c.pedido.email)}<br><b>Valor:</b> ${formatarReais(c.pedido.valor_total)}<br><b>Cobrança no gateway:</b> ${esc(c.pedido.gateway_cobranca_id)}`)}
     <p>Entre em contato com a pessoa e faça o estorno pelo painel do Asaas, se for o caso.</p>`,
  )
  const texto = `Pedido ${codigo} pago após expirar, sem estoque. Comprador: ${c.pedido.nome_completo} (${c.pedido.email}). Valor: ${formatarReais(c.pedido.valor_total)}. Cobrança: ${c.pedido.gateway_cobranca_id}. Verificar estorno.`
  return { assunto, html, texto }
}
