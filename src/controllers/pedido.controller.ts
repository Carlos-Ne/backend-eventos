import { NextFunction, Request, Response } from 'express';
import { PedidoService } from '../services/pedido.service';
import { AppError } from '../utils/AppError';

export class PedidoController {
  constructor(private readonly pedidoService: PedidoService) {}

  criar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const pedido = await this.pedidoService.criar(req.body);
      res.status(201).json(pedido);
    } catch (error) {
      next(error);
    }
  };

  listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventoId = req.query.evento_id ? Number(req.query.evento_id) : undefined;
      const statusPagamento = req.query.status_pagamento
        ? String(req.query.status_pagamento)
        : undefined;
      const email = req.query.email ? String(req.query.email) : undefined;

      const pedidos = await this.pedidoService.listar({
        evento_id: eventoId && !Number.isNaN(eventoId) ? eventoId : undefined,
        status_pagamento: statusPagamento,
        email,
      });

      res.json(pedidos);
    } catch (error) {
      next(error);
    }
  };

  buscarPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        throw new AppError('ID inválido.', 400);
      }

      const pedido = await this.pedidoService.buscarPorId(id);
      res.json(pedido);
    } catch (error) {
      next(error);
    }
  };

  atualizarPagamento = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        throw new AppError('ID inválido.', 400);
      }

      const pedido = await this.pedidoService.atualizarPagamento(id, req.body);
      res.json(pedido);
    } catch (error) {
      next(error);
    }
  };
}
