// =================================================================
// DATAS E FUSO HORÁRIO
// -----------------------------------------------------------------
// A Casa fica em Campina Grande (PB). Igual ao core (ADR 0005), "hoje"
// é calculado no fuso America/Fortaleza: UTC-3, sem horário de verão.
// =================================================================
export const FUSO = "America/Fortaleza"
export const FUSO_OFFSET = "-03:00"

// Data de hoje no formato AAAA-MM-DD, no fuso da Casa.
// O Asaas usa este formato no vencimento da cobrança (dueDate).
export function hojeNoFuso(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    agora,
  )
}

export function somarMinutos(data: Date, minutos: number): Date {
  return new Date(data.getTime() + minutos * 60_000)
}

// "24/12/2026" (para e-mails)
export function formatarData(data: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, dateStyle: "short" }).format(data)
}

// "24/12/2026 14:30" (para e-mails)
export function formatarDataHora(data: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, dateStyle: "short", timeStyle: "short" }).format(data)
}
