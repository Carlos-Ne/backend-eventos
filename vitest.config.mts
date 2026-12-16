import { defineConfig } from "vitest/config"

// Testes:
//   tests/unit         -> funções puras e services com repositórios falsos (não precisam de banco)
//   tests/integration  -> rotas HTTP de verdade, num banco de TESTE (DATABASE_URL_TEST)
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/support/global-setup.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL:
        process.env.DATABASE_URL_TEST ?? "postgresql://postgres:postgres@localhost:5432/db_eventos_teste?schema=public",
      JWT_SECRET: "segredo_de_teste_com_mais_de_32_caracteres_123456",
      AUTH_MODO: "local",
      PAGAMENTO_MODO: "simulado",
      EMAIL_MODO: "arquivo",
      EMAIL_PASTA: "storage/emails-teste",
      EMAIL_EQUIPE: "equipe@teste.local",
      ASAAS_WEBHOOK_TOKEN: "token-webhook-teste",
      UPLOAD_PASTA: "storage/uploads-teste",
    },
    // Os testes de integração usam o mesmo banco: um arquivo por vez.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
})
