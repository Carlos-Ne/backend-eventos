// =================================================================
// Regras usadas por mais de um service (evita copiar e colar)
// =================================================================
import { Evento, STATUS_EVENTO_EDITAVEL, TipoEvento } from "../models/evento.model"
import { IEventoRepository } from "../repositories/evento.repository"
import { NaoEncontradoError, RegraNegocioError } from "../utils/AppError"

// Para cadastrar ou alterar conteúdo (item ou pedido escolar), o evento
// precisa existir, ser do tipo certo e ainda estar editável.
export async function buscarEventoEditavelDoTipo(
  eventos: IEventoRepository,
  evento_id: number,
  tipo: TipoEvento,
): Promise<Evento> {
  const evento = await eventos.buscarPorId(evento_id)
  if (!evento) throw new NaoEncontradoError("Evento")
  if (evento.tipo_evento !== tipo) {
    throw new RegraNegocioError(`Este evento é do tipo ${evento.tipo_evento}, não ${tipo}.`)
  }
  if (!STATUS_EVENTO_EDITAVEL.includes(evento.status_evento)) {
    throw new RegraNegocioError(`Evento ${evento.status_evento} não pode mais ser alterado.`)
  }
  return evento
}

// Para o cliente ver o conteúdo, o evento precisa estar PUBLICADO e ser do tipo certo.
// Se não estiver, respondemos 404: o cliente nem fica sabendo que o rascunho existe.
export async function buscarEventoPublicoDoTipo(
  eventos: IEventoRepository,
  evento_id: number,
  tipo?: TipoEvento,
): Promise<Evento> {
  const evento = await eventos.buscarPorId(evento_id)
  if (!evento || evento.status_evento !== "PUBLICADO" || (tipo && evento.tipo_evento !== tipo)) {
    throw new NaoEncontradoError("Evento")
  }
  return evento
}
