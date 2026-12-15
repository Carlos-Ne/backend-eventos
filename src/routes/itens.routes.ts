import { Router } from 'express';
// Quando tiver o controller de itens no container.ts, importe-o aqui:
import { bazarItemController } from '../repositories/container';

export const itensRoutes = Router();

// Exemplos de endpoints para BazarItem:
 itensRoutes.get('/', bazarItemController.listar);
 itensRoutes.get('/:id', bazarItemController.buscarPorId);
 itensRoutes.post('/', bazarItemController.criar);
 itensRoutes.patch('/:id', bazarItemController.atualizar);
 itensRoutes.delete('/:id', bazarItemController.remover);

export default itensRoutes;
