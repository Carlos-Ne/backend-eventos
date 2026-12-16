// =================================================================
// CONFIGURAÇÕES (variáveis de ambiente)
// -----------------------------------------------------------------
// Tudo que muda de um computador para outro fica no .env e é lido
// AQUI, num lugar só. O resto do código importa `env` e nunca lê
// process.env direto. Se algo obrigatório faltar, a API nem liga e
// diz o que está errado (melhor do que quebrar no meio de uma compra).
// =================================================================
import "dotenv/config"

function texto(nome: string, padrao = ""): string {
  return (process.env[nome] ?? padrao).trim()
}

function inteiro(nome: string, padrao: number, min = 1): number {
  const bruto = process.env[nome]
  if (bruto === undefined || bruto.trim() === "") return padrao
  const n = Number(bruto)
  if (!Number.isInteger(n) || n < min) {
    throw new Error(`${nome} deve ser um número inteiro maior ou igual a ${min}.`)
  }
  return n
}

function opcao<T extends string>(nome: string, permitidos: readonly T[], padrao: T): T {
  const valor = texto(nome, padrao) as T
  if (!permitidos.includes(valor)) {
    throw new Error(`${nome} deve ser um destes: ${permitidos.join(", ")}.`)
  }
  return valor
}

const nodeEnv = texto("NODE_ENV", "development")
const emProducao = nodeEnv === "production"
const emTeste = nodeEnv === "test"

// ---------------- Autenticação ----------------
// "core":  o token vem do login do sistema principal (backend-csds). A API
//          confere a assinatura com o MESMO JWT_SECRET do core e pergunta ao
//          core (GET /auth/me) quem é o usuário e qual o perfil dele.
// "local": desenvolvimento sem o core. A API gera tokens de teste
//          (POST /auth/dev-token ou npm run token:dev). Bloqueado em produção.
const authModo = opcao("AUTH_MODO", ["core", "local"] as const, "local")
const jwtSecret = texto("JWT_SECRET")
if (jwtSecret.length < 32) {
  throw new Error(
    "JWT_SECRET ausente ou curto (mínimo 32 caracteres). Use o MESMO valor do backend-csds (core). " +
      "Para gerar um: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"",
  )
}
const coreApiUrl = texto("CORE_API_URL").replace(/\/+$/, "")
if (authModo === "core" && !coreApiUrl) {
  throw new Error("Com AUTH_MODO=core, informe CORE_API_URL (endereço do backend-csds).")
}
if (authModo === "local" && emProducao) {
  throw new Error("AUTH_MODO=local é só para desenvolvimento. Em produção use AUTH_MODO=core.")
}

// ---------------- Pagamento (Pix) ----------------
// "simulado": gera um Pix de mentira e libera o botão "Simular pagamento".
// "asaas":    cria a cobrança de verdade no Asaas (sandbox ou produção).
const pagamentoModo = opcao("PAGAMENTO_MODO", ["simulado", "asaas"] as const, "simulado")
const asaasApiKey = texto("ASAAS_API_KEY")
if (pagamentoModo === "asaas" && !asaasApiKey) {
  throw new Error("Com PAGAMENTO_MODO=asaas, informe ASAAS_API_KEY (Asaas > Integrações > Chave de API).")
}
if (pagamentoModo === "simulado" && emProducao) {
  throw new Error("PAGAMENTO_MODO=simulado não pode ser usado em produção.")
}

// ---------------- E-mail ----------------
// "arquivo": não envia nada; salva cada e-mail como .html em storage/emails
//            (ótimo para testar sem configurar servidor de e-mail).
// "smtp":    envia de verdade (Mailpit no Docker, Gmail, Brevo...).
const emailModo = opcao("EMAIL_MODO", ["arquivo", "smtp"] as const, "arquivo")
const smtpHost = texto("SMTP_HOST")
if (emailModo === "smtp" && !smtpHost) {
  throw new Error("Com EMAIL_MODO=smtp, informe SMTP_HOST, SMTP_PORT e (se precisar) SMTP_USUARIO/SMTP_SENHA.")
}

export const env = {
  nodeEnv,
  emProducao,
  emTeste,
  porta: inteiro("PORT", 3002),
  // Ex.: CORS_ORIGIN=http://localhost:3003,https://eventos.exemplo.com
  corsOrigins: texto("CORS_ORIGIN", "http://localhost:3003")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  // Endereço público do frontend: usado nos links dos e-mails.
  frontendUrl: texto("FRONTEND_URL", "http://localhost:3003").replace(/\/+$/, ""),
  // Endereço público desta API: usado para montar a URL das imagens nos e-mails.
  apiPublicUrl: texto("API_PUBLIC_URL", "http://localhost:3002").replace(/\/+$/, ""),

  auth: {
    modo: authModo,
    jwtSecret,
    coreApiUrl,
    // Iguais aos do backend-csds (src/lib/jwt.ts do core).
    issuer: texto("JWT_ISSUER", "backend-csds"),
    audience: texto("JWT_AUDIENCE", "frontend-csds"),
  },

  pagamento: {
    modo: pagamentoModo,
    // Quantos minutos o cliente tem para pagar o Pix antes de o pedido expirar.
    expiracaoMinutos: inteiro("PIX_EXPIRACAO_MINUTOS", 30),
    asaas: {
      apiKey: asaasApiKey,
      // Sandbox: https://api-sandbox.asaas.com  ·  Produção: https://api.asaas.com
      baseUrl: texto("ASAAS_BASE_URL", "https://api-sandbox.asaas.com").replace(/\/+$/, ""),
      // Token que você define ao cadastrar o webhook no painel do Asaas.
      webhookToken: texto("ASAAS_WEBHOOK_TOKEN"),
    },
    // Dados usados pelo Pix simulado.
    simulado: {
      chave: texto("PIX_CHAVE", "pix@casasaodomingossavio.org.br"),
      nomeRecebedor: texto("PIX_NOME_RECEBEDOR", "CASA SAO DOMINGOS SAVIO"),
      cidade: texto("PIX_CIDADE", "CAMPINA GRANDE"),
    },
  },

  email: {
    modo: emailModo,
    remetente: texto("EMAIL_REMETENTE", "Casa São Domingos Sávio <eventos@casasaodomingossavio.org.br>"),
    // Quem recebe o aviso de "novo pedido pago" (equipe da Casa). Vazio = não envia.
    equipe: texto("EMAIL_EQUIPE"),
    pastaArquivo: texto("EMAIL_PASTA", "storage/emails"),
    smtp: {
      host: smtpHost,
      porta: inteiro("SMTP_PORT", 587),
      seguro: texto("SMTP_SEGURO", "false") === "true",
      usuario: texto("SMTP_USUARIO"),
      senha: texto("SMTP_SENHA"),
    },
    maxTentativas: inteiro("EMAIL_MAX_TENTATIVAS", 3),
  },

  uploads: {
    pasta: texto("UPLOAD_PASTA", "uploads"),
    tamanhoMaximoBytes: inteiro("UPLOAD_TAMANHO_MAXIMO_MB", 5) * 1024 * 1024,
  },

  // Desligado nos testes automáticos para não atrapalhar.
  limitarRequisicoes: !emTeste && texto("LIMITAR_REQUISICOES", "true") === "true",
}
