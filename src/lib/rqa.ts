// RQA (Auditoria → RQA, só na Acrópole): as reuniões realizadas do mês com o BANT que o BDR preencheu, a
// validação do closer ("RQA validada?" no Pipefácil, obrigatória para tirar o lead da Reunião Realizada do
// Funil de Vendas) e a validação do gerente comercial (feita no Senatus). Trazida da página RQA do sistema
// antigo (18/11/2026). A comissão de RQA do BDR é aprovadas pelo gerente × valor (R$ 30), paga no dia 15
// do mês seguinte; a previsão (validadas pelo closer × valor) só mostra o que vem. Fica só nesta página:
// não entra na Comissão do mês.
import type { LeadAuditoria } from "@/lib/integracoes/auditoria";
import type { CanalPortal } from "@/lib/integracoes/config";

/**
 * Valor de cada RQA validada, por canal do lead. Vorp: R$ 30 no outbound e R$ 20 no inbound (Diretor,
 * 2026-12-15; antes 20 e 10). Referido e Eventos pagam como inbound. A Auditoria → RQA usa os mesmos valores.
 */
export const RQA_VALOR: Record<string, Record<CanalPortal, number>> = {
  vorp: { outbound: 30, inbound: 20, indicacao: 20, eventos: 20 },
};

export type SituacaoRqa = "validada" | "nao_validada" | "aguardando" | "sem_registro";
export type DecisaoGerente = "aprovada" | "reprovada";
export type ValidacaoGerente = { decisao: DecisaoGerente; observacao: string | null; atualizadoEm: string; atualizadoPor: string | null };

const semAcento = (s: string | null | undefined) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Situação da RQA de uma reunião realizada (como no sistema antigo):
 * - validada / nao_validada: o closer preencheu "RQA validada?";
 * - aguardando: sem a validação e o lead ainda está na Reunião Realizada do Funil de Vendas (ou ainda no
 *   funil do BDR): o closer ainda vai validar;
 * - sem_registro: sem a validação, mas o lead já saiu da Reunião Realizada (proposta, ganho…) ou foi
 *   perdido. Tem de ser acertado no Pipefácil.
 */
export function situacaoDaRqa(l: Pick<LeadAuditoria, "rqa" | "status" | "etapa" | "funil">): SituacaoRqa {
  const v = semAcento(l.rqa);
  if (v === "sim" || v === "true") return "validada";
  if (v === "nao" || v === "false") return "nao_validada";
  if (l.status === "lost") return "sem_registro";
  if (/vendas/i.test(l.funil) && (l.status === "won" || semAcento(l.etapa) !== "reuniao realizada")) return "sem_registro";
  return "aguardando";
}

/** Quantos dos quatro campos do BANT estão preenchidos (Faturamento, Cargo, Necessidade, Timing). */
export const bantPreenchidos = (l: Pick<LeadAuditoria, "faturamento" | "cargo" | "necessidade" | "timing">) =>
  [l.faturamento, l.cargo, l.necessidade, l.timing].filter(Boolean).length;

export type ResumoRqa = {
  realizadas: number;
  validada: number;
  nao_validada: number;
  aguardando: number;
  sem_registro: number;
  bantIncompleto: number;
  aprovadas: number;
  reprovadas: number;
  semGerente: number;
  /** Validadas pelo closer × valor. */
  previsao: number;
  /** Aprovadas pelo gerente × valor (a oficial). */
  comissao: number;
};

/** Valor da RQA: fixo, ou pelo lead (o valor muda com o canal). */
export type ValorRqa = number | ((l: LeadAuditoria) => number);

export function resumirRqa(lista: LeadAuditoria[], gerente: Map<string, ValidacaoGerente>, valor: ValorRqa): ResumoRqa {
  const valorDe = (l: LeadAuditoria) => (typeof valor === "number" ? valor : valor(l));
  const conta = (s: SituacaoRqa) => lista.filter((l) => situacaoDaRqa(l) === s).length;
  const aprovadasLista = lista.filter((l) => gerente.get(l.id)?.decisao === "aprovada");
  const aprovadas = aprovadasLista.length;
  const reprovadas = lista.filter((l) => gerente.get(l.id)?.decisao === "reprovada").length;
  const validada = conta("validada");
  return {
    realizadas: lista.length,
    validada,
    nao_validada: conta("nao_validada"),
    aguardando: conta("aguardando"),
    sem_registro: conta("sem_registro"),
    bantIncompleto: lista.filter((l) => bantPreenchidos(l) < 4).length,
    aprovadas,
    reprovadas,
    semGerente: lista.length - aprovadas - reprovadas,
    previsao: lista.filter((l) => situacaoDaRqa(l) === "validada").reduce((s, l) => s + valorDe(l), 0),
    comissao: aprovadasLista.reduce((s, l) => s + valorDe(l), 0),
  };
}

/** Dia do pagamento da comissão de RQA do mês (AAAA-MM): o dia 15 do mês seguinte. */
export function pagamentoDoMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return m === 12 ? `${a + 1}-01-15` : `${a}-${String(m + 1).padStart(2, "0")}-15`;
}


const dataBR = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) : null);

/** RQAs aprovadas pelo gerente cuja reunião foi realizada no mês (AAAA-MM), com o valor pelo canal do lead (pura). */
export function rqasAprovadasDoMes(leads: LeadAuditoria[], aprovadas: Set<string>, mes: string, slug: string, padrao = 30) {
  return leads
    .filter((l) => l.agendadaEm && l.realizadaEm && aprovadas.has(l.id) && dataBR(l.realizadaEm)?.slice(0, 7) === mes)
    .map((l) => ({ lead: l, valor: RQA_VALOR[slug]?.[l.canal as CanalPortal] ?? padrao }));
}
