// =================================================================
// LAYOUT DOS E-MAILS (identidade visual da Casa São Domingos Sávio)
// -----------------------------------------------------------------
// E-mail não aceita CSS moderno: por isso tudo é tabela e estilo
// "inline". Cores do guia de identidade visual:
//   Azul Institucional #0F3256 · Verde Esperança #6E9B27
//   Fundo Geral #F4F7FA · Texto Secundário #64748B
// =================================================================

// SEMPRE escapar o que veio do usuário (nome, item...) antes de pôr no
// HTML. Sem isso, alguém poderia cadastrar um nome com <script>.
export function esc(texto: string | null | undefined): string {
  return (texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export const COR = {
  azul: "#0F3256",
  verde: "#6E9B27",
  verdeClaro: "#EEF5E3",
  fundo: "#F4F7FA",
  borda: "#E2E8F0",
  texto: "#1E293B",
  secundario: "#64748B",
  ambar: "#F59E0B",
}

export function botao(texto: string, href: string): string {
  return `<a href="${esc(href)}" style="display:inline-block;background:${COR.verde};color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${esc(texto)}</a>`
}

export function caixa(conteudo: string, fundo = COR.fundo): string {
  return `<div style="background:${fundo};border-radius:12px;padding:16px 18px;margin:16px 0">${conteudo}</div>`
}

// Tabela simples de linhas "descrição ...... valor".
export function tabela(linhas: [string, string][], total?: [string, string]): string {
  const tr = linhas
    .map(
      ([a, b]) =>
        `<tr><td style="padding:6px 0;color:${COR.texto}">${a}</td><td style="padding:6px 0;text-align:right;white-space:nowrap">${b}</td></tr>`,
    )
    .join("")
  const tt = total
    ? `<tr><td style="padding:10px 0 0;border-top:1px solid ${COR.borda};font-weight:800">${total[0]}</td><td style="padding:10px 0 0;border-top:1px solid ${COR.borda};text-align:right;font-weight:800;color:${COR.verde}">${total[1]}</td></tr>`
    : ""
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:15px">${tr}${tt}</table>`
}

export function layout(titulo: string, corpo: string): string {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;background:${COR.fundo};font-family:'Plus Jakarta Sans',Arial,Helvetica,sans-serif;color:${COR.texto}">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${COR.fundo};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="background:${COR.azul};padding:20px 28px;color:#fff">
  <div style="font-size:12px;letter-spacing:2px;color:#9BC54A;font-weight:700">MÓDULO DE EVENTOS</div>
  <div style="font-size:20px;font-weight:800;margin-top:4px">Casa São Domingos Sávio</div>
</td></tr>
<tr><td style="height:4px;background:${COR.verde}"></td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">
  <h1 style="margin:0 0 12px;font-size:22px;color:${COR.azul}">${esc(titulo)}</h1>
  ${corpo}
</td></tr>
<tr><td style="padding:18px 28px;background:${COR.fundo};color:${COR.secundario};font-size:12px;text-align:center">
  “Educação, fé e oportunidades para um futuro melhor.”<br>
  Este é um e-mail automático. Para dúvidas, fale com a equipe da Casa.
</td></tr>
</table></td></tr></table></body></html>`
}
