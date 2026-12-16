// CONTROLLER: Pedido (cliente e admin).
import { Request, Response } from "express"
import { PedidoService } from "../services/pedido.service"
import { lerPaginacao } from "../utils/paginacao"
import { lerId, lerToken } from "../utils/validacao"
import { validarCriarPedido, validarFiltrosPedido } from "../validators/pedido.validator"

type Query = Record<string, unknown>

export class PedidoController {
  constructor(private readonly service: PedidoService) {}

  // ---------------- Cliente ----------------
  criar = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.criar(validarCriarPedido(req.body)))
  }

  buscarPublico = async (req: Request, res: Response) => {
    res.json(await this.service.buscarPublico(lerToken(req.params.token)))
  }

  verificarPagamento = async (req: Request, res: Response) => {
    res.json(await this.service.verificarPagamento(lerToken(req.params.token)))
  }

  simularPagamento = async (req: Request, res: Response) => {
    res.json(await this.service.simularPagamento(lerToken(req.params.token)))
  }

  // ---------------- Admin ----------------
  listar = async (req: Request, res: Response) => {
    const q = req.query as Query
    res.json(await this.service.listar(validarFiltrosPedido(q), lerPaginacao(q)))
  }

  buscar = async (req: Request, res: Response) => {
    res.json(await this.service.buscarAdmin(lerId(req.params.id)))
  }

  sincronizar = async (req: Request, res: Response) => {
    res.json(await this.service.sincronizar(lerId(req.params.id)))
  }

  confirmarManualmente = async (req: Request, res: Response) => {
    res.json(await this.service.confirmarManualmente(lerId(req.params.id)))
  }

  cancelar = async (req: Request, res: Response) => {
    res.json(await this.service.cancelar(lerId(req.params.id)))
  }

  marcarRetirado = async (req: Request, res: Response) => {
    res.json(await this.service.marcarRetirado(lerId(req.params.id)))
  }

  reenviarConfirmacao = async (req: Request, res: Response) => {
    res.status(202).json(await this.service.reenviarConfirmacao(lerId(req.params.id)))
  }
}
