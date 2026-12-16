// =================================================================
// npm run token:dev -- ADMIN "Maria Coordenadora"
// Gera um token de TESTE para usar no Swagger (botão Authorize) ou no
// frontend, sem precisar do core. Só funciona com AUTH_MODO=local.
// =================================================================
import { env } from "../config/env"
import { LocalVerificador } from "../gateways/auth/local.verificador"
import { PERFIS, Perfil } from "../models/usuario.model"

const perfil = (process.argv[2] ?? "ADMIN").toUpperCase() as Perfil
if (!PERFIS.includes(perfil)) {
  console.error(`Perfil inválido. Use: ${PERFIS.join(", ")}`)
  process.exit(1)
}
if (env.auth.modo !== "local") {
  console.error("Este script só funciona com AUTH_MODO=local.")
  process.exit(1)
}
const token = new LocalVerificador(env.auth).emitir(perfil, process.argv[3])
console.log(`\nToken de teste (${perfil}, válido por 8h):\n\n${token}\n`)
