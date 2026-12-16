// =================================================================
// CONTROLLER: Evento
// -----------------------------------------------------------------
// O controller é o "atendente": recebe a requisição HTTP, entrega ao
// service e devolve a resposta. NÃO tem regra de negócio e NÃO fala
// com o banco. Cada método tem 2 ou 3 linhas:
//   1. lê/valida o que chegou (validators/)
//   2. chama o service
//   3. responde com o status HTTP certo (200, 201, 204)
// Sem try/catch: no Express 5, erro de função async vai sozinho para
// o error.middleware.
// Os métodos são arrow functions para o `this` funcionar quando a rota
// recebe `eventoController.listar` solto.
// =================================================================
import { Request, Response } from "express"
import { TIPOS_EVENTO } from "../models/evento.model"
import { EventoService } from "../services/evento.service"
import { lerEnum, lerId } from "../utils/validacao"
import { validarAtualizarEvento, validarCriarEvento, validarFiltrosEvento } from "../validators/evento.validator"

type Query = Record<string, unknown>

export class EventoController {
  constructor(private readonly service: EventoService) {}

  // ---------------- Cliente ----------------
  listarPublicos = async (req: Request, res: Response) => {
    res.json(await this.service.listarPublicos(lerEnum((req.query as Query).tipo_evento, "tipo_evento", TIPOS_EVENTO)))
  }

  buscarPublico = async (req: Request, res: Response) => {
    res.json(await this.service.buscarPublico(lerId(req.params.id)))
  }

  // ---------------- Admin ----------------
  listar = async (req: Request, res: Response) => {
    res.json(await this.service.listar(validarFiltrosEvento(req.query as Query)))
  }

  buscar = async (req: Request, res: Response) => {
    res.json(await this.service.buscar(lerId(req.params.id)))
  }

  criar = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.criar(validarCriarEvento(req.body), req.usuario!))
  }

  atualizar = async (req: Request, res: Response) => {
    res.json(await this.service.atualizar(lerId(req.params.id), validarAtualizarEvento(req.body)))
  }

  revisao = async (req: Request, res: Response) => {
    res.json(await this.service.revisao(lerId(req.params.id)))
  }

  publicar = async (req: Request, res: Response) => {
    res.json(await this.service.publicar(lerId(req.params.id)))
  }

  encerrar = async (req: Request, res: Response) => {
    res.json(await this.service.encerrar(lerId(req.params.id)))
  }

  cancelar = async (req: Request, res: Response) => {
    res.json(await this.service.cancelar(lerId(req.params.id)))
  }

  remover = async (req: Request, res: Response) => {
    await this.service.remover(lerId(req.params.id))
    res.status(204).send() // 204 = deu certo e não há conteúdo para devolver
  }
}
