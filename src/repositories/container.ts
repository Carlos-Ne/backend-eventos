import { PrismaClient } from '@prisma/client';
import { UsuarioRepository } from './usuario.repository';
import { ClienteRepository } from './cliente.repository';
import { ProdutoRepository } from './produto.repository';
import { OrcamentoRepository } from './orcamento.repository';
import { PedidoRepository } from './pedido.repository';

import { AuthService } from '../services/auth.service';
import { ClienteService } from '../services/cliente.service';
import { ProdutoService } from '../services/produto.service';
import { OrcamentoService } from '../services/orcamento.service';
import { PedidoService } from '../services/pedido.service';

import { AuthController } from '../controllers/auth.controller';
import { ClienteController } from '../controllers/cliente.controller';
import { ProdutoController } from '../controllers/produto.controller';
import { OrcamentoController } from '../controllers/orcamento.controller';
import { PedidoController } from '../controllers/pedido.controller';

export const prisma = new PrismaClient();

// Repositórios com persistência Prisma ORM
export const usuarioRepository = new UsuarioRepository();
export const clienteRepository = new ClienteRepository();
export const produtoRepository = new ProdutoRepository();
export const orcamentoRepository = new OrcamentoRepository();
export const pedidoRepository = new PedidoRepository(prisma);

// Services (Recebem os repositórios diretamente via injeção de dependência)
export const authService = new AuthService(usuarioRepository);
export const clienteService = new ClienteService(clienteRepository);
export const produtoService = new ProdutoService(produtoRepository);
export const orcamentoService = new OrcamentoService(
  orcamentoRepository,
  clienteRepository,
  produtoRepository,
  usuarioRepository
);
export const pedidoService = new PedidoService(pedidoRepository);

// Controllers
export const authController = new AuthController(authService);
export const clienteController = new ClienteController(clienteService);
export const produtoController = new ProdutoController(produtoService);
export const orcamentoController = new OrcamentoController(orcamentoService);
export const pedidoController = new PedidoController(pedidoService);
import { BazarItemRepository } from './bazar-item.repository';
import { BazarItemService } from '../services/bazar-item.service';
import { BazarItemController } from '../controllers/bazar-item.controller';

export const bazarItemRepository = new BazarItemRepository(prisma);
export const bazarItemService = new BazarItemService(bazarItemRepository);
export const bazarItemController = new BazarItemController(bazarItemService);
import { EventoRepository } from './evento.repository';
import { EventosService } from '../services/eventos.service';
import { EventoController } from '../controllers/evento.controller';

export const eventoRepository = new EventoRepository(prisma);
export const eventosService = new EventosService(eventoRepository);
export const eventoController = new EventoController(eventosService);
