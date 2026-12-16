// =================================================================
// CONTRATO do enviador de e-mail
// -----------------------------------------------------------------
// Duas implementações:
//   - ArquivoEnviador: salva cada e-mail como .html na pasta
//     storage/emails (desenvolvimento, sem servidor de e-mail).
//   - SmtpEnviador: envia de verdade via SMTP (Mailpit, Gmail, Brevo...).
// Troca pelo .env (EMAIL_MODO). O NotificacaoService não percebe.
// =================================================================
export interface EmailParaEnviar {
  para: string
  assunto: string
  html: string
  texto: string
}

export interface IEnviadorDeEmail {
  enviar(email: EmailParaEnviar): Promise<void>
}
