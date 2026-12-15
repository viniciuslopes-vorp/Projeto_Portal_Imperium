import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewerContext } from "@/lib/preview";
import { hojeBR } from "@/lib/data-br";
import { buscarComissoesNegocios, diretorEGestor, semComissaoDoDiretor, type PapelComissao } from "@/lib/comissao-negocio";

export const dynamic = "force-dynamic";

const MESES = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const PAPEL: Record<PapelComissao, string> = { closer: "Fechamento", sdr: "SDR", bdr: "BDR", head: "Gestão", diretor: "Gestão (Diretor)" };
const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });
const dataCurta = (iso: string) => (iso ? iso.split("-").reverse().slice(0, 2).join("/") : "—");

/** Comissão da equipe da Acrópole, para o gestor comercial: todas as pessoas do time, sem a comissão do Diretor. */
export default async function ComissaoEquipeAcropolePage(props: { searchParams: Promise<{ mes?: string }> }) {
  const searchParams = await props.searchParams;
  const supabase = await createClient();
  const viewer = await getViewerContext(supabase);
  if (!viewer) redirect("/login");

  // Só o gestor da Acrópole e o Diretor abrem esta tela.
  const { data: perfis } = await createAdminClient().from("profiles").select("id, full_name, role, ativo");
  const { diretorId, gestorId } = diretorEGestor(perfis ?? []);
  if (viewer.effectiveRole !== "diretor" || (viewer.effectiveId !== gestorId && viewer.effectiveId !== diretorId)) redirect("/");

  const hoje = hojeBR();
  const m = /^(\d{4})-(\d{2})$/.exec(searchParams.mes ?? "");
  const ano = m ? Number(m[1]) : Number(hoje.slice(0, 4));
  const mes = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? Number(m[2]) : Number(hoje.slice(5, 7));
  const ant = mes === 1 ? `${ano - 1}-12` : `${ano}-${String(mes - 1).padStart(2, "0")}`;
  const seg = mes === 12 ? `${ano + 1}-01` : `${ano}-${String(mes + 1).padStart(2, "0")}`;

  const [acropole] = semComissaoDoDiretor(await buscarComissoesNegocios(supabase, ano, mes, ["vorp"]));
  const pessoas = (acropole?.pessoas ?? []).filter((p) => p.total > 0.004);
  const total = pessoas.reduce((s, p) => s + p.total, 0);
  const pago = pessoas.reduce((s, p) => s + p.pago, 0);
  const pagamento = (acropole?.pagamento ?? `${seg}-15`).split("-").reverse().join("/");

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">Comissão da equipe · Acrópole</h1>
          <p className="mt-1 text-sm text-stone-400">
            {MESES[mes]} de {ano} · calculada sobre o valor recebido de cada venda · pagamento em {pagamento}.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link href={`/comissao-acropole?mes=${ant}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            ← {MESES[mes === 1 ? 12 : mes - 1]}
          </Link>
          <Link href={`/comissao-acropole?mes=${seg}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            {MESES[mes === 12 ? 1 : mes + 1]} →
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-gold/40 bg-imperium-surface p-4">
        <p className="text-[10px] uppercase tracking-widest text-stone-500">Total da equipe em {MESES[mes]}</p>
        <p className="mt-1 text-2xl font-semibold text-gold-bright">{moeda(total)}</p>
        <p className="text-xs text-stone-500">
          Já pago: {moeda(pago)} · a pagar: <span className="text-stone-300">{moeda(total - pago)}</span>
        </p>
        <p className="mt-1 text-xs text-stone-500">Partes de CRM aparecem aqui, mas quem paga é o Galácticos (Match Sales).</p>
      </div>

      {pessoas.length === 0 ? (
        <p className="text-sm text-stone-500">Nenhuma comissão da Acrópole neste mês.</p>
      ) : (
        <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
          <ul className="divide-y divide-imperium-line">
            {pessoas.map((p) => (
              <li key={p.id} className="py-2">
                <details>
                  <summary className="flex cursor-pointer select-none items-center gap-3 text-sm">
                    <span className="min-w-0 flex-1 truncate text-stone-100">{p.nome}</span>
                    <span className="hidden text-xs text-stone-500 sm:inline">
                      {(Object.entries(p.porPapel) as [PapelComissao, number][]).map(([k, v]) => `${PAPEL[k]} ${moeda(v)}`).join(" · ")}
                    </span>
                    {p.pago > 0 && <span className="shrink-0 text-xs text-success-bright">pago {moeda(p.pago)}</span>}
                    <span className="shrink-0 font-semibold text-gold-bright">{moeda(p.total)}</span>
                  </summary>
                  <table className="mt-2 w-full text-xs text-stone-400">
                    <tbody>
                      {p.itens
                        .slice()
                        .sort((a, b) => (a.data < b.data ? 1 : -1))
                        .map((i, idx) => (
                          <tr key={idx} className="border-t border-imperium-line/60">
                            <td className="w-12 py-1">{dataCurta(i.data)}</td>
                            <td className="py-1">
                              {i.cliente ?? "—"}
                              {i.pagoEm && <span className="ml-2 rounded bg-success/15 px-1.5 py-0.5 text-[10px] text-success-bright">pago em {dataCurta(i.pagoEm)}</span>}
                            </td>
                            <td className="py-1">
                              {PAPEL[i.papel]}
                              {i.crm && " · parte de CRM (Match Sales paga)"}
                              {i.tipo === "implantacao" && " · implantação"}
                              {i.tipo === "recorrencia" && " · recorrência confirmada"}
                              {i.tipo === "rqa" && ` · RQA aprovada (${i.canalRqa === "outbound" ? "outbound" : "inbound"})`}
                              {i.tipo === "restante" && " · restante de venda anterior"}
                            </td>
                            <td className="py-1 text-right">{i.tipo === "rqa" ? "valor fixo" : i.ajustado ? "valor definido" : `${i.pct.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% de ${moeda(i.base)}`}</td>
                            <td className="py-1 text-right text-stone-200">{moeda(i.valor)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
