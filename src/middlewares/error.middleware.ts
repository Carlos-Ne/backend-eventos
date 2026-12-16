// =================================================================
// MIDDLEWARE DE ERROS (sempre o último do app.ts)
// -----------------------------------------------------------------
// Todo erro lançado em qualquer camada chega aqui. No Express 5, erro
// em função async já vem sozinho (não precisa de try/catch nem de
// express-async-errors).
//   - AppError e filhas: erro esperado -> status dele.
//   - Erros conhecidos do Prisma: rede de segurança (409/404).
//   - JSON quebrado / corpo grande / upload grande: 400/413.
//   - Qualquer outra coisa: 500 genérico (o detalhe vai só pro log).
// Formato sempre igual ao core: { "status": "error", "message": "..." }
// =================================================================
import { NextFunction, Request, Response } from "express"
import { Prisma } from "@prisma/client"
import { MulterError } from "multer"
import { AppError } from "../utils/AppError"

const errosPrisma: Record<string, { status: number; message: string }> = {
  P2002: { status: 409, message: "Já existe um registro com estes dados." },
  P2003: { status: 409, message: "Operação bloqueada: existem registros vinculados." },
  P2025: { status: 404, message: "Registro não encontrado." },
}

export function errorMiddleware(erro: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (erro instanceof AppError) {
    res.status(erro.statusCode).json({ status: "error", message: erro.message })
    return
  }

  if (erro instanceof Prisma.PrismaClientKnownRequestError && errosPrisma[erro.code]) {
    const { status, message } = errosPrisma[erro.code]
    res.status(status).json({ status: "error", message })
    return
  }

  if (erro instanceof MulterError) {
    const message =
      erro.code === "LIMIT_FILE_SIZE"
        ? "Imagem acima do tamanho máximo (5 MB)."
        : `Erro no envio do arquivo: ${erro.message}`
    res.status(erro.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ status: "error", message })
    return
  }

  const erroCorpo = erro as Error & { type?: string }
  if (erroCorpo.type === "entity.parse.failed") {
    res.status(400).json({ status: "error", message: "JSON inválido no corpo da requisição." })
    return
  }
  if (erroCorpo.type === "entity.too.large") {
    res.status(413).json({ status: "error", message: "Corpo da requisição muito grande." })
    return
  }

  console.error("Erro inesperado:", erro)
  res.status(500).json({ status: "error", message: "Erro interno do servidor." })
}

// Rota que não existe: mesmo formato de erro (o core usa a resposta padrão).
export function rotaNaoEncontrada(req: Request, res: Response): void {
  res.status(404).json({ status: "error", message: `Rota ${req.method} ${req.path} não existe.` })
}
