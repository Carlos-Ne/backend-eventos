// =================================================================
// ENVIADOR "ARQUIVO" — não envia, salva o e-mail em disco
// -----------------------------------------------------------------
// Abra storage/emails/*.html no navegador para ver como ficou.
// =================================================================
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { EmailParaEnviar, IEnviadorDeEmail } from "./email.gateway"

export class ArquivoEnviador implements IEnviadorDeEmail {
  constructor(
    private readonly pasta: string,
    private readonly remetente: string,
  ) {}

  async enviar(email: EmailParaEnviar): Promise<void> {
    await mkdir(this.pasta, { recursive: true })
    const quando = new Date().toISOString().replace(/[:.]/g, "-")
    const nome = `${quando}-${email.para.replace(/[^a-z0-9]+/gi, "_")}.html`
    const cabecalho =
      `<!-- De: ${this.remetente} | Para: ${email.para} | Assunto: ${email.assunto} -->\n` +
      `<div style="font:13px monospace;background:#fffbe6;padding:8px;border-bottom:1px solid #eee">` +
      `<b>Para:</b> ${email.para} &nbsp; <b>Assunto:</b> ${email.assunto}</div>\n`
    const destino = path.join(this.pasta, nome)
    await writeFile(destino, cabecalho + email.html, "utf8")
    console.log(`[e-mail] salvo em ${destino}`)
  }
}
