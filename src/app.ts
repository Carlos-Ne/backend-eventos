// =================================================================
// APP — configura o Express (segurança, docs, arquivos e rotas)
// -----------------------------------------------------------------
// Separado do server.ts para os testes usarem o app sem abrir porta.
// A ordem importa: segurança -> corpo JSON -> rotas -> 404 -> erros.
// =================================================================
import path from "node:path"
import express from "express"
import cors from "cors"
import helmet from "helmet"
import { env } from "./config/env"
import { prisma } from "./config/database"
import { criarRotaDocs } from "./config/api-docs"
import { routes } from "./routes"
import { errorMiddleware, rotaNaoEncontrada } from "./middlewares/error.middleware"

export const app = express()

// Atrás de proxy (Render, Nginx da VPS): pega o IP real para o limite de requisições.
app.set("trust proxy", 1)

// Swagger (fora de produção). Fica antes do helmet, cuja política de
// segurança bloquearia os scripts da página do Swagger.
if (!env.emProducao) {
  app.use("/docs", criarRotaDocs())
  app.get("/api-docs", (_req, res) => res.redirect("/docs"))
}

// crossOriginResourcePolicy "cross-origin": deixa o frontend (outra porta)
// exibir as fotos de /uploads.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }))
app.use(cors({ origin: env.corsOrigins.length > 0 ? env.corsOrigins : false }))
app.use(express.json({ limit: "100kb" }))

// Fotos guardadas no próprio servidor (pasta uploads/).
app.use(
  "/uploads",
  express.static(path.resolve(env.uploads.pasta), {
    maxAge: "7d",
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  }),
)

app.get("/", (_req, res) => {
  res.json({ status: "Online", modulo: "Eventos", documentacao: env.emProducao ? null : "/docs" })
})

// Confirma que a API está no ar E que o banco responde.
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ status: "Online", banco: "conectado", pagamento: env.pagamento.modo, email: env.email.modo })
  } catch {
    res.status(503).json({ status: "Offline", banco: "desconectado" })
  }
})

// Rotas na raiz (igual ao core) e com o prefixo usado na VPS da cardev.
app.use(routes)
app.use("/tecinfo/labs/api-eventos", routes)

app.use(rotaNaoEncontrada)
app.use(errorMiddleware) // sempre por último
