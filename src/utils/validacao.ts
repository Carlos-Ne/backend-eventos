// =================================================================
// FUNÇÕES DE VALIDAÇÃO (usadas por todos os validators)
// -----------------------------------------------------------------
// O corpo da requisição chega como `unknown`: pode ser qualquer coisa.
// Cada função confere UM campo e devolve o valor já no tipo certo e
// normalizado (sem espaços nas pontas, enum em maiúsculas, CPF só com
// dígitos...), ou lança ValidacaoError (HTTP 400).
//
// Convenção (igual ao core):
//   obrigatorio: true   -> faltou = erro
//   obrigatorio: false  -> faltou = undefined (não mexe no campo)
//   aceitaNulo: true    -> null ou "" = null (apaga o campo num PATCH)
// =================================================================
import { ValidacaoError } from "./AppError"
import { FUSO_OFFSET } from "./datas"

export type Corpo = Record<string, unknown>

interface Opcoes {
  obrigatorio?: boolean
  aceitaNulo?: boolean
}

// Garante que o corpo é um objeto { ... } (e não lista, texto ou nada).
export function lerCorpo(body: unknown): Corpo {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidacaoError("O corpo da requisição deve ser um objeto JSON.")
  }
  return body as Corpo
}

type Estado = "ausente" | "nulo" | "presente"

function estado(valor: unknown, campo: string, op: Opcoes): Estado {
  const vazio = valor === undefined || valor === null || (typeof valor === "string" && valor.trim() === "")
  if (!vazio) return "presente"
  if (op.obrigatorio) throw new ValidacaoError(`O campo "${campo}" é obrigatório.`)
  if (valor === undefined) return "ausente"
  if (op.aceitaNulo) return "nulo"
  return "ausente"
}

// ---------------- Texto ----------------
export function lerTexto(
  valor: unknown,
  campo: string,
  op: Opcoes & { min?: number; max?: number } = {},
): string | null | undefined {
  const e = estado(valor, campo, op)
  if (e === "nulo") return null
  if (e === "ausente") return undefined
  if (typeof valor !== "string") throw new ValidacaoError(`O campo "${campo}" deve ser um texto.`)

  // Espaços repetidos viram um só ("Bazar   de Natal" -> "Bazar de Natal").
  const texto = valor.trim().replace(/[ \t]+/g, " ")
  if (op.min !== undefined && texto.length < op.min) {
    throw new ValidacaoError(`O campo "${campo}" deve ter pelo menos ${op.min} caracteres.`)
  }
  if (op.max !== undefined && texto.length > op.max) {
    throw new ValidacaoError(`O campo "${campo}" deve ter no máximo ${op.max} caracteres.`)
  }
  return texto
}

// ---------------- Inteiro ----------------
// Aceita 10 ou "10" (da URL tudo chega como texto). Recusa 10.5 e "10abc".
export function lerInteiro(
  valor: unknown,
  campo: string,
  op: Opcoes & { min?: number; max?: number } = {},
): number | null | undefined {
  const e = estado(valor, campo, op)
  if (e === "nulo") return null
  if (e === "ausente") return undefined

  const n = typeof valor === "string" && /^-?\d+$/.test(valor.trim()) ? Number(valor) : valor
  if (typeof n !== "number" || !Number.isSafeInteger(n)) {
    throw new ValidacaoError(`O campo "${campo}" deve ser um número inteiro.`)
  }
  if (op.min !== undefined && n < op.min) {
    throw new ValidacaoError(`O campo "${campo}" deve ser maior ou igual a ${op.min}.`)
  }
  if (op.max !== undefined && n > op.max) {
    throw new ValidacaoError(`O campo "${campo}" deve ser menor ou igual a ${op.max}.`)
  }
  return n
}

// ---------------- Sim/não ----------------
// No corpo só aceita true/false; na URL aceita "true"/"false".
export function lerBooleano(valor: unknown, campo: string, op: Opcoes = {}): boolean | undefined {
  if (estado(valor, campo, op) !== "presente") return undefined
  if (valor === true || valor === "true") return true
  if (valor === false || valor === "false") return false
  throw new ValidacaoError(`O campo "${campo}" deve ser true ou false.`)
}

// ---------------- Lista fixa (enum) ----------------
// Aceita minúsculas: "bazar" vira "BAZAR".
export function lerEnum<T extends string>(
  valor: unknown,
  campo: string,
  permitidos: readonly T[],
  op: Opcoes = {},
): T | undefined {
  if (estado(valor, campo, op) !== "presente") return undefined
  const texto = typeof valor === "string" ? valor.trim().toUpperCase() : valor
  if (!permitidos.includes(texto as T)) {
    throw new ValidacaoError(`Valor inválido para "${campo}". Use: ${permitidos.join(", ")}.`)
  }
  return texto as T
}

// Variante para opções em minúsculas vindas da URL (?ordenar=menor_preco).
export function lerOpcao<T extends string>(valor: unknown, campo: string, permitidos: readonly T[]): T | undefined {
  if (valor === undefined || valor === "") return undefined
  const texto = String(valor).trim().toLowerCase()
  if (!permitidos.includes(texto as T)) {
    throw new ValidacaoError(`Valor inválido para "${campo}". Use: ${permitidos.join(", ")}.`)
  }
  return texto as T
}

// Vários valores separados por vírgula na URL: ?categoria=CALCADOS,OUTROS
export function lerListaEnum<T extends string>(
  valor: unknown,
  campo: string,
  permitidos: readonly T[],
): T[] | undefined {
  if (valor === undefined || valor === "") return undefined
  const partes = (Array.isArray(valor) ? valor : String(valor).split(",")).map((v) => String(v).trim()).filter(Boolean)
  if (partes.length === 0) return undefined
  return [...new Set(partes.map((p) => lerEnum(p, campo, permitidos)!))]
}

// ---------------- Data ----------------
// Aceita "2026-12-20" ou data e hora ISO ("2026-12-20T14:00:00-03:00").
// Data sem hora usa o fuso da Casa (America/Fortaleza, UTC-3). Com
// `fimDoDia`, "2026-12-24" vira 24/12 às 23:59:59, para o último dia contar inteiro.
export function lerData(valor: unknown, campo: string, op: Opcoes & { fimDoDia?: boolean } = {}): Date | undefined {
  if (estado(valor, campo, op) !== "presente") return undefined
  if (typeof valor !== "string") {
    throw new ValidacaoError(`O campo "${campo}" deve ser uma data no formato AAAA-MM-DD.`)
  }
  const texto = valor.trim()
  const soDia = /^\d{4}-\d{2}-\d{2}$/.test(texto)
  const iso = soDia ? `${texto}T${op.fimDoDia ? "23:59:59.999" : "00:00:00.000"}${FUSO_OFFSET}` : texto
  const data = new Date(iso)
  // Confere também datas impossíveis, como 2026-02-31.
  if (Number.isNaN(data.getTime()) || (soDia && !dataExiste(texto))) {
    throw new ValidacaoError(`O campo "${campo}" não é uma data válida.`)
  }
  return data
}

function dataExiste(aaaaMmDd: string): boolean {
  const [a, m, d] = aaaaMmDd.split("-").map(Number)
  const dt = new Date(Date.UTC(a, m - 1, d))
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

// ---------------- Lista de textos ----------------
export function lerListaTexto(
  valor: unknown,
  campo: string,
  op: Opcoes & { minItens?: number; maxItens?: number; maxCaracteres?: number } = {},
): string[] | undefined {
  if (estado(valor, campo, op) !== "presente") return undefined
  if (!Array.isArray(valor)) throw new ValidacaoError(`O campo "${campo}" deve ser uma lista.`)
  const itens = valor
    .map((v, i) => lerTexto(v, `${campo}[${i}]`, { max: op.maxCaracteres ?? 120 }))
    .filter((v): v is string => !!v)
  const unicos = [...new Set(itens)]
  if (op.minItens !== undefined && unicos.length < op.minItens) {
    throw new ValidacaoError(`O campo "${campo}" deve ter pelo menos ${op.minItens} item(ns).`)
  }
  if (op.maxItens !== undefined && unicos.length > op.maxItens) {
    throw new ValidacaoError(`O campo "${campo}" aceita no máximo ${op.maxItens} itens.`)
  }
  return unicos
}

// Tags de gostos: "#Desenho" vira "desenho". Sem acento? Mantém acentos.
export function lerTags(valor: unknown, campo = "tags"): string[] | undefined {
  const lista = lerListaTexto(valor, campo, { maxItens: 10, maxCaracteres: 31 })
  if (!lista) return undefined
  const tags = lista.map((t) => t.replace(/^#+/, "").trim().toLowerCase()).filter(Boolean)
  for (const t of tags) {
    if (t.length > 30 || !/^[\p{L}\p{N} _-]+$/u.test(t)) {
      throw new ValidacaoError(`Tag inválida: "${t}". Use só letras, números, espaço, - ou _ (até 30).`)
    }
  }
  return [...new Set(tags)]
}

// ---------------- Lista de ids ----------------
export function lerListaIds(
  valor: unknown,
  campo: string,
  op: Opcoes & { maxItens?: number } = {},
): number[] | undefined {
  if (estado(valor, campo, op) !== "presente") return undefined
  if (!Array.isArray(valor)) throw new ValidacaoError(`O campo "${campo}" deve ser uma lista de ids.`)
  if (op.maxItens !== undefined && valor.length > op.maxItens) {
    throw new ValidacaoError(`O campo "${campo}" aceita no máximo ${op.maxItens} itens.`)
  }
  const ids = valor.map((v, i) => lerInteiro(v, `${campo}[${i}]`, { obrigatorio: true, min: 1 }) as number)
  if (new Set(ids).size !== ids.length) throw new ValidacaoError(`O campo "${campo}" tem ids repetidos.`)
  return ids
}

// ---------------- Ids e tokens da URL ----------------
export function lerId(valor: unknown, campo = "id"): number {
  return lerInteiro(valor, campo, { obrigatorio: true, min: 1, max: 2_147_483_647 }) as number
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function lerToken(valor: unknown, campo = "token"): string {
  if (typeof valor !== "string" || !UUID.test(valor)) {
    throw new ValidacaoError(`O "${campo}" informado é inválido.`)
  }
  return valor.toLowerCase()
}

// ---------------- Dados pessoais ----------------
export function lerEmail(valor: unknown, campo = "email"): string {
  const email = (lerTexto(valor, campo, { obrigatorio: true, max: 191 }) as string).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new ValidacaoError(`O campo "${campo}" não é um e-mail válido.`)
  }
  return email
}

// "(83) 98888-7777" -> "83988887777"
export function lerTelefone(valor: unknown, campo = "telefone"): string {
  const digitos = (lerTexto(valor, campo, { obrigatorio: true, max: 20 }) as string).replace(/\D/g, "")
  if (!/^\d{10,11}$/.test(digitos)) {
    throw new ValidacaoError(`O campo "${campo}" deve ter DDD + número (10 ou 11 dígitos).`)
  }
  return digitos
}

// "123.456.789-09" -> "12345678909", conferindo os dígitos verificadores.
export function lerCpf(valor: unknown, campo = "cpf"): string {
  const digitos = (lerTexto(valor, campo, { obrigatorio: true, max: 14 }) as string).replace(/\D/g, "")
  if (!cpfValido(digitos)) throw new ValidacaoError(`O ${campo.toUpperCase()} informado é inválido.`)
  return digitos
}

// Algoritmo oficial do CPF: os 2 últimos dígitos são calculados a partir dos 9 primeiros.
export function cpfValido(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false
  const digito = (base: string, pesoInicial: number) => {
    const soma = [...base].reduce((acc, d, i) => acc + Number(d) * (pesoInicial - i), 0)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  const d1 = digito(cpf.slice(0, 9), 10)
  const d2 = digito(cpf.slice(0, 10), 11)
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10])
}

// Impede o cliente de mandar campos que o sistema calcula (ex.: valor_total).
export function proibirCampos(corpo: Corpo, campos: string[], motivo: string): void {
  for (const campo of campos) {
    if (campo in corpo) throw new ValidacaoError(`O campo "${campo}" não pode ser enviado: ${motivo}`)
  }
}

// PATCH vazio não faz sentido.
export function exigirAlgumCampo(dto: object): void {
  if (Object.values(dto).every((v) => v === undefined)) {
    throw new ValidacaoError("Envie pelo menos um campo para alterar.")
  }
}
