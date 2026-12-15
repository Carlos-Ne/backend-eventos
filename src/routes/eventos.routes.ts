import { Router } from 'express';
// Quando tiver o controller de eventos no container.ts, importe-o aqui:
import { eventoController } from '../repositories/container';

export const eventosRoutes = Router();

//Exemplos de endpoints para Evento:
eventosRoutes.get('/', eventoController.listar);
eventosRoutes.get('/:id', eventoController.buscarPorId);
eventosRoutes.post('/', eventoController.criar);
eventosRoutes.patch('/:id', eventoController.atualizar);
eventosRoutes.delete('/:id', eventoController.remover);

export default eventosRoutes;
