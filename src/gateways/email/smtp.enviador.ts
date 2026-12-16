// =================================================================
// ENVIADOR SMTP (nodemailer)
// -----------------------------------------------------------------
// Exemplos de configuração no .env:
//   Mailpit (Docker, caixa de teste em http://localhost:8025):
//     SMTP_HOST=localhost  SMTP_PORT=1025
//   Gmail (precisa de "senha de app" na conta Google):
//     SMTP_HOST=smtp.gmail.com  SMTP_PORT=465  SMTP_SEGURO=true
//     SMTP_USUARIO=conta@gmail.com  SMTP_SENHA=senha-de-app
// =================================================================
import nodemailer, { Transporter } from "nodemailer"
import { EmailParaEnviar, IEnviadorDeEmail } from "./email.gateway"

interface ConfigSmtp {
  host: string
  porta: number
  seguro: boolean
  usuario: string
  senha: string
}

export class SmtpEnviador implements IEnviadorDeEmail {
  private readonly transporte: Transporter

  constructor(
    config: ConfigSmtp,
    private readonly remetente: string,
  ) {
    this.transporte = nodemailer.createTransport({
      host: config.host,
      port: config.porta,
      secure: config.seguro,
      auth: config.usuario ? { user: config.usuario, pass: config.senha } : undefined,
    })
  }

  async enviar(email: EmailParaEnviar): Promise<void> {
    await this.transporte.sendMail({
      from: this.remetente,
      to: email.para,
      subject: email.assunto,
      html: email.html,
      text: email.texto,
    })
  }
}
