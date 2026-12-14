import { Router } from 'express';
import { orcamentoRoutes } from './orcamento.routes';
import { produtoRoutes } from './produto.routes';
import { pedidosRoutes } from './pedidos.roures';
// Se o seu itens.routes.ts exportar `itensRoutes` (ou `default`), importe aqui:
// import { itensRoutes } from './itens.routes';

export const routes = Router();

// Rota de status/healthcheck da API
routes.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'online',
    aplicacao: 'EV, Eventos',
    versao: '1.0.0',
    dataHora: new Date().toISOString(),
  });
});

// routes.use('/auth', authRoutes);
// routes.use('/usuarios', authRoutes);
// routes.use('/clientes', clienteRoutes);
routes.use('/produtos', produtoRoutes);
// routes.use('/orcamentos', orcamentoRoutes);
routes.use('/pedidos', pedidosRoutes);
// routes.use('/itens', itensRoutes);

export default routes;
