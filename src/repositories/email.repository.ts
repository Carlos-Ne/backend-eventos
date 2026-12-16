// CONTRATO do repositório de E-mails (fila + histórico).
import { EmailEnvio, TipoEmail } from "../models/email.model"

export interface NovoEmail {
  pedido_id: number | null
  tipo: TipoEmail
  destinatario: string
  assunto: string
  corpo_html: string
  corpo_texto: string
}

export interface IEmailRepository {
  enfileirar(dados: NovoEmail): Promise<EmailEnvio>
  // PENDENTES e FALHOS que ainda podem tentar de novo, dos mais antigos primeiro.
  listarParaEnvio(maxTentativas: number, limite: number): Promise<EmailEnvio[]>
  // "Pega" o e-mail para enviar, contando a tentativa. Devolve false se outro
  // processo já pegou (a API pode rodar em mais de uma instância): assim o
  // mesmo e-mail nunca é enviado duas vezes.
  reservarParaEnvio(id: number, tentativasLidas: number): Promise<boolean>
  marcarEnviado(id: number, quando: Date): Promise<void>
  marcarFalha(id: number, erro: string): Promise<void>
  listarDoPedido(pedido_id: number): Promise<EmailEnvio[]>
}
