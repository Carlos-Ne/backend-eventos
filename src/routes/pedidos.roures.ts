// src/routes/pedidos.routes.ts
import { Router } from 'express';
import { pedidoController } from '../repositories/container';

const pedidosRoutes = Router();

pedidosRoutes.post('/', pedidoController.criar);
pedidosRoutes.get('/', pedidoController.listar);
pedidosRoutes.get('/:id', pedidoController.buscarPorId);
pedidosRoutes.patch('/:id/pagamento', pedidoController.atualizarPagamento);

export { pedidosRoutes };
