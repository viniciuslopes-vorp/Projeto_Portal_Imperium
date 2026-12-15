// Resumo de Comissões (Diretor, Alan e Guilherme Viana): quanto cada pessoa recebe de cada empresa no mês, com o já pago
// e o a pagar. Quem paga a parte de CRM de uma venda da Acrópole é a Match Sales (Galácticos), não a Acrópole.
import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarComissoesNegocios, diretorEGestor } from "@/lib/comissao-negocio";
import { buscarComissaoEnergia, SLUG_ENERGY } from "@/lib/energy-time";

export const EMPRESAS_RESUMO = [
  { chave: "vorp", nome: "Acrópole" },
  { chave: "vorp-finance", nome: "Vorp Capital" },
  { chave: "matchsales", nome: "Galácticos" },
  { chave: "vorp-energy", nome: "Maximus Energy" },
] as const;

export type LinhaResumo = { id: string; nome: string; porEmpresa: Record<string, number>; pagoEmpresa: Record<string, number>; total: number; pago: number };
export type ResumoComissoes = { linhas: LinhaResumo[]; porEmpresa: Record<string, { total: number; pago: number }>; total: number; pago: number; energiaIndisponivel: boolean };

/** Soma o valor de uma pessoa em uma empresa (pura): vira linha nova ou acumula na existente. */
export function somar(mapa: Map<string, LinhaResumo>, id: string, nome: string, empresa: string, valor: number, pago: boolean) {
  const l = mapa.get(id) ?? { id, nome, porEmpresa: {}, pagoEmpresa: {}, total: 0, pago: 0 };
  l.porEmpresa[empresa] = (l.porEmpresa[empresa] ?? 0) + valor;
  l.total += valor;
  if (pago) {
    l.pago += valor;
    l.pagoEmpresa[empresa] = (l.pagoEmpresa[empresa] ?? 0) + valor;
  }
  mapa.set(id, l);
}

export async function buscarResumoComissoes(admin: SupabaseClient, ano: number, mes: number): Promise<ResumoComissoes> {
  const mapa = new Map<string, LinhaResumo>();
  const dados = await buscarComissoesNegocios(admin, ano, mes, ["vorp", "vorp-finance", "matchsales"]);
  for (const n of dados) {
    for (const p of n.pessoas) {
      for (const i of p.itens) {
        // A parte de CRM da Acrópole sai da Match Sales.
        const empresa = n.slug === "vorp" && i.crm ? "matchsales" : n.slug;
        somar(mapa, p.id, p.nome, empresa, i.valor, !!i.pagoEm);
      }
    }
  }

  // Maximus Energy: calculada à parte (primeira fatura da Sunne); o sistema não registra pagamento dela.
  let energiaIndisponivel = false;
  try {
    const ce = await buscarComissaoEnergia(admin, { ano, mes });
    const [{ data: negocio }, { data: perfis }] = await Promise.all([
      admin.from("negocios").select("id").eq("slug", SLUG_ENERGY).maybeSingle(),
      admin.from("profiles").select("id, full_name, role, ativo").eq("ativo", true),
    ]);
    const nomePor = new Map((perfis ?? []).map((p) => [p.id as string, p.full_name as string]));
    for (const p of ce.pessoas) if (p.total > 0.004) somar(mapa, p.id, p.nome, SLUG_ENERGY, p.total, false);
    const { data: head } = negocio ? await admin.from("profile_negocios").select("profile_id").eq("negocio_id", negocio.id).eq("cargo", "head").limit(1) : { data: null };
    const headId = head?.[0]?.profile_id as string | undefined;
    if (headId && ce.headTotal > 0.004) somar(mapa, headId, nomePor.get(headId) ?? "—", SLUG_ENERGY, ce.headTotal, false);
    // O Diretor: o mesmo que a Comissão do Mês usa (Diretor que não é o gestor comercial).
    const { diretorId } = diretorEGestor(perfis ?? []);
    if (diretorId && ce.diretorTotal > 0.004) somar(mapa, diretorId, nomePor.get(diretorId) ?? "—", SLUG_ENERGY, ce.diretorTotal, false);
  } catch (e) {
    console.error("buscarResumoComissoes: Energy indisponível:", e);
    energiaIndisponivel = true;
  }

  const linhas = Array.from(mapa.values()).filter((l) => l.total > 0.004).sort((a, b) => b.total - a.total);
  const porEmpresa: ResumoComissoes["porEmpresa"] = {};
  for (const e of EMPRESAS_RESUMO) porEmpresa[e.chave] = { total: linhas.reduce((s, l) => s + (l.porEmpresa[e.chave] ?? 0), 0), pago: linhas.reduce((s, l) => s + (l.pagoEmpresa[e.chave] ?? 0), 0) };
  return { linhas, porEmpresa, total: linhas.reduce((s, l) => s + l.total, 0), pago: linhas.reduce((s, l) => s + l.pago, 0), energiaIndisponivel };
}
