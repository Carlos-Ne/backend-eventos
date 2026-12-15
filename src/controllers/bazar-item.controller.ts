import { NextFunction, Request, Response } from 'express';
import { BazarItemService } from '../services/bazar-item.service';
import { AppError } from '../utils/AppError';

export class BazarItemController {
  constructor(private readonly bazarItemService: BazarItemService) {}

  criar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const item = await this.bazarItemService.criar(req.body);
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };

  listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventoId = req.query.evento_id ? Number(req.query.evento_id) : undefined;
      const categoria = req.query.categoria ? String(req.query.categoria) : undefined;
      const status = req.query.status ? String(req.query.status) : undefined;

      const itens = await this.bazarItemService.listar({
        evento_id: eventoId && !Number.isNaN(eventoId) ? eventoId : undefined,
        categoria,
        status,
      });

      res.json(itens);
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

      const item = await this.bazarItemService.buscarPorId(id);
      res.json(item);
    } catch (error) {
      next(error);
    }
  };

  atualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        throw new AppError('ID inválido.', 400);
      }

      const item = await this.bazarItemService.atualizar(id, req.body);
      res.json(item);
    } catch (error) {
      next(error);
    }
  };

  remover = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        throw new AppError('ID inválido.', 400);
      }

      await this.bazarItemService.remover(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
