// Acrescenta `req.usuario` ao tipo Request do Express.
// Quem preenche é o middleware de autenticação (rotas /admin).
import { UsuarioAutenticado } from "../models/usuario.model"

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado
    }
  }
}

export {}
