import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hojeBR } from "@/lib/data-br";
import { podeVerResumoComissoes } from "@/lib/visao-executiva";
import { buscarResumoComissoes, EMPRESAS_RESUMO } from "@/lib/resumo-comissoes";

export const dynamic = "force-dynamic";

const MESES = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });
const celula = (v: number | undefined) => (v && v > 0.004 ? moeda(v) : "—");

/** Resumo de Comissões: quanto cada pessoa recebe de cada empresa no mês. Só o Diretor, Alan e Guilherme Viana. */
export default async function ResumoComissoesPage(props: { searchParams: Promise<{ mes?: string }> }) {
  const searchParams = await props.searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!podeVerResumoComissoes(user.id)) redirect("/");

  const hoje = hojeBR();
  const m = /^(\d{4})-(\d{2})$/.exec(searchParams.mes ?? "");
  const ano = m ? Number(m[1]) : Number(hoje.slice(0, 4));
  const mes = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? Number(m[2]) : Number(hoje.slice(5, 7));
  const ant = mes === 1 ? `${ano - 1}-12` : `${ano}-${String(mes - 1).padStart(2, "0")}`;
  const seg = mes === 12 ? `${ano + 1}-01` : `${ano}-${String(mes + 1).padStart(2, "0")}`;
  const pagamento = `15/${seg.slice(5, 7)}/${seg.slice(0, 4)}`;

  const r = await buscarResumoComissoes(createAdminClient(), ano, mes);
  const th = "px-3 py-2 text-right text-[10px] font-medium uppercase tracking-widest text-stone-500";
  const td = "px-3 py-2 text-right";

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">Resumo de Comissões</h1>
          <p className="mt-1 text-sm text-stone-400">
            {MESES[mes]} de {ano} · quanto cada pessoa recebe de cada empresa · pagamento em {pagamento}.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link href={`/resumo-comissoes?mes=${ant}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            ← {MESES[mes === 1 ? 12 : mes - 1]}
          </Link>
          <Link href={`/resumo-comissoes?mes=${seg}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            {MESES[mes === 12 ? 1 : mes + 1]} →
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-gold/40 bg-imperium-surface p-4">
          <p className="text-[10px] uppercase tracking-widest text-stone-500">Total do mês</p>
          <p className="mt-1 text-2xl font-semibold text-gold-bright">{moeda(r.total)}</p>
        </div>
        <div className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
          <p className="text-[10px] uppercase tracking-widest text-stone-500">Já pago</p>
          <p className="mt-1 text-2xl font-semibold text-stone-100">{moeda(r.pago)}</p>
        </div>
        <div className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
          <p className="text-[10px] uppercase tracking-widest text-stone-500">A pagar</p>
          <p className="mt-1 text-2xl font-semibold text-stone-100">{moeda(r.total - r.pago)}</p>
        </div>
      </div>

      <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm tabular-nums">
            <thead className="border-b border-imperium-line">
              <tr>
                <th className={`${th} text-left`}>Pessoa</th>
                {EMPRESAS_RESUMO.map((e) => (
                  <th key={e.chave} className={th}>
                    {e.nome}
                  </th>
                ))}
                <th className={th}>Total</th>
                <th className={th}>Já pago</th>
                <th className={th}>A pagar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-imperium-line/60 text-stone-300">
              {r.linhas.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2 text-stone-100">{l.nome}</td>
                  {EMPRESAS_RESUMO.map((e) => (
                    <td key={e.chave} className={td}>
                      {celula(l.porEmpresa[e.chave])}
                    </td>
                  ))}
                  <td className={`${td} font-semibold text-stone-100`}>{moeda(l.total)}</td>
                  <td className={`${td} ${l.pago > 0.004 ? "text-success-bright" : ""}`}>{celula(l.pago)}</td>
                  <td className={`${td} font-semibold text-gold-bright`}>{moeda(l.total - l.pago)}</td>
                </tr>
              ))}
              {r.linhas.length === 0 && (
                <tr>
                  <td colSpan={EMPRESAS_RESUMO.length + 4} className="px-3 py-4 text-stone-500">
                    Nenhuma comissão neste mês.
                  </td>
                </tr>
              )}
            </tbody>
            {r.linhas.length > 0 && (
              <tfoot className="border-t border-imperium-line font-semibold text-stone-100">
                <tr>
                  <td className="px-3 py-2">Total</td>
                  {EMPRESAS_RESUMO.map((e) => (
                    <td key={e.chave} className={td}>
                      {moeda(r.porEmpresa[e.chave].total)}
                    </td>
                  ))}
                  <td className={td}>{moeda(r.total)}</td>
                  <td className={td}>{moeda(r.pago)}</td>
                  <td className={`${td} text-gold-bright`}>{moeda(r.total - r.pago)}</td>
                </tr>
                <tr className="text-stone-400">
                  <td className="px-3 py-2 font-normal">Já pago</td>
                  {EMPRESAS_RESUMO.map((e) => (
                    <td key={e.chave} className={`${td} font-normal`}>
                      {celula(r.porEmpresa[e.chave].pago)}
                    </td>
                  ))}
                  <td colSpan={3} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <ul className="mt-3 space-y-1 text-xs text-stone-500">
          <li>A parte de CRM das vendas da Acrópole (Bamex, Penner) é paga pela Match Sales e está na coluna Galácticos.</li>
          <li>Acrópole inclui as RQAs aprovadas pelo gerente comercial no mês.</li>
          <li>Maximus Energy vem da primeira fatura da Sunne e não tem registro de pagamento no Senatus: aparece sempre como a pagar.</li>
          {r.energiaIndisponivel && <li className="text-amber-300">Maximus Energy indisponível agora (Sunne não respondeu): a coluna está zerada.</li>}
        </ul>
      </section>
    </main>
  );
}
