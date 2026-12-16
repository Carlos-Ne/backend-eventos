// =================================================================
// CONTAINER — monta as peças e liga uma na outra
// -----------------------------------------------------------------
// É o ÚNICO lugar do projeto que faz `new` de repositório, gateway,
// service e controller. Ordem: repositórios -> gateways -> services ->
// controllers. Isso se chama "injeção de dependência".
//
// Querem trocar o Pix? Muda o .env (PAGAMENTO_MODO). Trocar o e-mail?
// EMAIL_MODO. Testar sem banco? Os testes montam os services com
// repositórios falsos e não passam por aqui.
//
// (Na cardev este arquivo ficava em repositories/container.ts; ele
//  monta TODAS as camadas, então subiu para a raiz de src/.)
// =================================================================
import { env } from "./config/env"
import { prisma } from "./config/database"

// Repositórios (banco)
import { PrismaApadrinhamentoRepository } from "./repositories/prisma/prisma-apadrinhamento.repository"
import { PrismaBazarItemRepository } from "./repositories/prisma/prisma-bazar-item.repository"
import { PrismaCarrinhoRepository } from "./repositories/prisma/prisma-carrinho.repository"
import { PrismaEmailRepository } from "./repositories/prisma/prisma-email.repository"
import { PrismaEventoRepository } from "./repositories/prisma/prisma-evento.repository"
import { PrismaImagemRepository } from "./repositories/prisma/prisma-imagem.repository"
import { PrismaPedidoRepository } from "./repositories/prisma/prisma-pedido.repository"

// Gateways (serviços externos)
import { IGatewayPagamento } from "./gateways/pagamento/pagamento.gateway"
import { AsaasGateway } from "./gateways/pagamento/asaas.gateway"
import { SimuladoGateway } from "./gateways/pagamento/simulado.gateway"
import { IEnviadorDeEmail } from "./gateways/email/email.gateway"
import { ArquivoEnviador } from "./gateways/email/arquivo.enviador"
import { SmtpEnviador } from "./gateways/email/smtp.enviador"
import { IVerificadorDeToken } from "./gateways/auth/auth.gateway"
import { CoreVerificador } from "./gateways/auth/core.verificador"
import { LocalVerificador } from "./gateways/auth/local.verificador"

// Services (regras de negócio)
import { ApadrinhamentoService } from "./services/apadrinhamento.service"
import { BazarItemService } from "./services/bazar-item.service"
import { CarrinhoService } from "./services/carrinho.service"
import { EventoService } from "./services/evento.service"
import { ImagemService } from "./services/imagem.service"
import { NotificacaoService } from "./services/notificacao.service"
import { PedidoService } from "./services/pedido.service"

// Controllers (HTTP)
import { ApadrinhamentoController } from "./controllers/apadrinhamento.controller"
import { AuthController } from "./controllers/auth.controller"
import { BazarItemController } from "./controllers/bazar-item.controller"
import { CarrinhoController } from "./controllers/carrinho.controller"
import { EventoController } from "./controllers/evento.controller"
import { ImagemController } from "./controllers/imagem.controller"
import { PedidoController } from "./controllers/pedido.controller"
import { WebhookController } from "./controllers/webhook.controller"

// Middlewares que dependem de configuração
import { criarAutenticacao } from "./middlewares/auth.middleware"
import { criarUploadDeImagem } from "./middlewares/upload.middleware"

const relogio = () => new Date()

// ---------------- 1. Repositórios ----------------
const eventoRepository = new PrismaEventoRepository(prisma)
const imagemRepository = new PrismaImagemRepository(prisma)
const bazarItemRepository = new PrismaBazarItemRepository(prisma)
const apadrinhamentoRepository = new PrismaApadrinhamentoRepository(prisma)
const carrinhoRepository = new PrismaCarrinhoRepository(prisma)
const pedidoRepository = new PrismaPedidoRepository(prisma)
const emailRepository = new PrismaEmailRepository(prisma)

// ---------------- 2. Gateways ----------------
export const gatewayPagamento: IGatewayPagamento =
  env.pagamento.modo === "asaas" ? new AsaasGateway(env.pagamento.asaas) : new SimuladoGateway(env.pagamento.simulado)

const enviadorDeEmail: IEnviadorDeEmail =
  env.email.modo === "smtp"
    ? new SmtpEnviador(env.email.smtp, env.email.remetente)
    : new ArquivoEnviador(env.email.pastaArquivo, env.email.remetente)

const verificadorLocal = env.auth.modo === "local" ? new LocalVerificador(env.auth) : null
const verificadorDeToken: IVerificadorDeToken = verificadorLocal ?? new CoreVerificador(env.auth)

// ---------------- 3. Services ----------------
export const notificacaoService = new NotificacaoService(
  emailRepository,
  enviadorDeEmail,
  pedidoRepository,
  eventoRepository,
  apadrinhamentoRepository,
  { frontendUrl: env.frontendUrl, emailEquipe: env.email.equipe, maxTentativas: env.email.maxTentativas },
  relogio,
)

export const imagemService = new ImagemService(imagemRepository, env.uploads.pasta)

export const pedidoService = new PedidoService(
  pedidoRepository,
  eventoRepository,
  bazarItemRepository,
  apadrinhamentoRepository,
  carrinhoRepository,
  gatewayPagamento,
  notificacaoService,
  notificacaoService,
  { expiracaoMinutos: env.pagamento.expiracaoMinutos },
  relogio,
)

export const eventoService = new EventoService(eventoRepository, imagemService, pedidoService, relogio)
export const bazarItemService = new BazarItemService(bazarItemRepository, eventoRepository, imagemService)
export const apadrinhamentoService = new ApadrinhamentoService(
  apadrinhamentoRepository,
  eventoRepository,
  imagemService,
  notificacaoService,
)
export const carrinhoService = new CarrinhoService(carrinhoRepository, bazarItemRepository, eventoRepository, relogio)

// ---------------- 4. Controllers ----------------
export const eventoController = new EventoController(eventoService)
export const bazarItemController = new BazarItemController(bazarItemService)
export const apadrinhamentoController = new ApadrinhamentoController(apadrinhamentoService)
export const carrinhoController = new CarrinhoController(carrinhoService)
export const pedidoController = new PedidoController(pedidoService)
export const imagemController = new ImagemController(imagemService)
export const webhookController = new WebhookController(pedidoService, env.pagamento.asaas.webhookToken)
export const authController = new AuthController(env.auth.modo, verificadorLocal)

// ---------------- 5. Middlewares configurados ----------------
export const autenticar = criarAutenticacao(verificadorDeToken)
export const uploadDeImagem = criarUploadDeImagem(env.uploads.pasta, env.uploads.tamanhoMaximoBytes)
