import Link from "next/link";
import type { LinhaResumo, PainelEsforco } from "@/lib/esforco-3c";

// Topo do Esforço 3C: abas por pré-vendas, funil com a taxa ideal e a realizada, tempo logado, tabela por
// pré-vendas, dia a dia e a qualificação dos alôs. Tudo do período do filtro; com um pré-vendas escolhido, só dele.

export type Ideais = { alo: number; conexao: number; agendamento: number | null };

const num = (v: number) => v.toLocaleString("pt-BR");
const taxa = (a: number, b: number) => (b > 0 ? a / b : null);
const fmtTaxa = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const nomeDia = (d: string) => `${SEMANA[new Date(`${d}T12:00:00Z`).getUTCDay()]} ${d.slice(8, 10)}/${d.slice(5, 7)}`;
const hora = (s: number | null) => (s === null ? "—" : `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`);
function tempo(s: number) {
  // Arredonda em minutos antes de separar as horas (senão 4h59min50s vira "4h60").
  const min = Math.round(s / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;
}

const caixa = "rounded-lg border border-imperium-line bg-imperium-surface p-4";
const titulo = "font-display text-lg text-stone-100";

/** Taxa realizada, com a cor e a seta de quem está acima ou abaixo da ideal. */
function Realizada({ real, ideal }: { real: number | null; ideal: number | null }) {
  if (real === null) return <span className="text-stone-500">—</span>;
  if (ideal === null) return <span className="text-stone-300">{fmtTaxa(real)}</span>;
  const ok = real >= ideal;
  return (
    <span className={ok ? "text-success-bright" : "text-wine-bright"} title={`${ok ? "Na meta ou acima" : "Abaixo"} da ideal (${fmtTaxa(ideal)})`}>
      {ok ? "▲" : "▼"} {fmtTaxa(real)}
    </span>
  );
}

export function AbasPreVendas({ nomes, escolhidos, link, cor }: { nomes: string[]; escolhidos: string[]; link: (nome: string | null) => string; cor: string }) {
  if (nomes.length === 0) return null;
  const aba = (rotulo: string, ativa: boolean, href: string) => (
    <Link
      key={rotulo}
      href={href}
      aria-current={ativa ? "page" : undefined}
      className={`shrink-0 border-b-2 px-4 py-2.5 text-sm ${ativa ? "font-semibold text-stone-100" : "border-transparent text-stone-400 hover:text-stone-100"}`}
      style={ativa ? { borderColor: `rgb(${cor})` } : undefined}
    >
      {rotulo}
    </Link>
  );
  return (
    <nav aria-label="Pré-vendas" className="flex overflow-x-auto border-b border-imperium-line">
      {aba("Time todo", escolhidos.length === 0, link(null))}
      {nomes.map((n) => aba(n, escolhidos.includes(n), link(n)))}
    </nav>
  );
}

export function ResumoEsforco({
  painel,
  pessoas,
  dias,
  agendamentos,
  ideais,
  cor,
  comTempo,
  avisoTempo,
  notaAgendamentos,
}: {
  painel: PainelEsforco;
  pessoas: LinhaResumo[];
  dias: LinhaResumo[];
  /** Agendamentos do período; null quando o filtro (campanha ou lista) não os divide. */
  agendamentos: number | null;
  ideais: Ideais;
  cor: string;
  comTempo: boolean;
  avisoTempo: string;
  notaAgendamentos: string;
}) {
  const t = painel.totais;
  const umDia = painel.porDia.length === 1;
  const umaPessoa = pessoas.length === 1;
  const etapas = [
    { nome: "Tentativas", valor: num(t.ligacoes), sub: "ligações discadas", ideal: null, real: null, de: "" },
    { nome: "Alôs", valor: num(t.alos), sub: "atendidas pelo pré-vendas", ideal: ideais.alo, real: taxa(t.alos, t.ligacoes), de: "das tentativas" },
    { nome: "Conexões", valor: num(t.conexoes), sub: `conversas de ${painel.segundosConexao} s ou mais`, ideal: ideais.conexao, real: taxa(t.conexoes, t.alos), de: "dos alôs" },
    { nome: "Agendamentos", valor: agendamentos === null ? "—" : num(agendamentos), sub: "reuniões do Outbound", ideal: ideais.agendamento, real: agendamentos === null ? null : taxa(agendamentos, t.conexoes), de: "das conexões" },
  ];
  const barras = umaPessoa ? dias.map((d) => ({ ...d, rotulo: nomeDia(d.chave) })) : pessoas.map((p) => ({ ...p, rotulo: p.chave }));
  const maior = Math.max(1, ...barras.map((b) => b.esperando + b.falando));
  const total = pessoas.reduce((s, p) => ({ esperando: s.esperando + p.esperando, falando: s.falando + p.falando }), { esperando: 0, falando: 0 });
  const semDono = painel.porPreVendas.filter((p) => !p.temDono);

  return (
    <>
      {/* Funil: quantidade, taxa realizada e ideal de cada passagem */}
      <section className={caixa}>
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {etapas.map((e) => (
            <div key={e.nome}>
              <p className="text-sm text-stone-300">{e.nome}</p>
              <p className="text-4xl font-semibold tabular-nums text-stone-100">{e.valor}</p>
              <p className="text-[12px] text-stone-500">{e.sub}</p>
              {e.ideal !== null && (
                <div className="mt-3 text-[13px]">
                  <p className="flex justify-between gap-2 tabular-nums">
                    <span className="text-stone-400">
                      Realizada <Realizada real={e.real} ideal={e.ideal} />
                    </span>
                    <span className="text-stone-400">
                      Ideal <span className="font-semibold text-stone-100">{fmtTaxa(e.ideal)}</span>
                    </span>
                  </p>
                  {/* A barra cheia é a ideal. */}
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-imperium-raised">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, ((e.real ?? 0) / e.ideal) * 100)}%`, backgroundColor: `rgb(${cor})` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-stone-500">{e.de}</p>
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-stone-500">{notaAgendamentos}</p>
      </section>

      {/* Tempo logado */}
      <section className={caixa}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className={titulo}>Tempo logado {umaPessoa && !umDia ? "por dia" : "no período"}</h2>
          {comTempo && <p className="text-sm text-stone-300 tabular-nums">Total {tempo(total.esperando + total.falando)}</p>}
        </div>
        {!comTempo ? (
          <p className="mt-2 text-sm text-stone-500">{avisoTempo}</p>
        ) : (
          <>
            <div className="mt-3 space-y-2">
              {barras.map((b) => (
                <div key={b.chave} className="grid grid-cols-[7.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm" title={`Em espera ${tempo(b.esperando)} · Falando ${tempo(b.falando)}`}>
                  <span className="truncate text-stone-200">{b.rotulo}</span>
                  <div className="flex h-6">
                    <div style={{ width: `${(b.esperando / maior) * 100}%`, backgroundColor: `rgb(${cor} / 0.35)` }} />
                    <div style={{ width: `${(b.falando / maior) * 100}%`, backgroundColor: `rgb(${cor})` }} />
                  </div>
                  <span className="text-right font-semibold tabular-nums text-stone-100">{tempo(b.esperando + b.falando)}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 text-[12px] text-stone-400">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3" style={{ backgroundColor: `rgb(${cor} / 0.35)` }} /> Em espera
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3" style={{ backgroundColor: `rgb(${cor})` }} /> Falando
              </span>
              <span>O pós-ligação fica de fora.</span>
            </p>
          </>
        )}
      </section>

      {/* Por pré-vendas (time) e dia a dia */}
      {!umaPessoa && pessoas.length > 0 && (
        <section className={caixa}>
          <h2 className={titulo}>Resultado por pré-vendas</h2>
          <Tabela coluna="Pré-vendas" linhas={pessoas.map((p) => ({ ...p, rotulo: p.chave }))} media={!umDia} ideais={ideais} comTempo={comTempo} comAgendamentos={agendamentos !== null} />
          {semDono.length > 0 && (
            <p className="mt-2 text-[11px] text-stone-500">
              Fora da tabela: {num(semDono.reduce((s, p) => s + p.ligacoes, 0))} tentativas de campanhas sem pré-vendas.
            </p>
          )}
        </section>
      )}
      {(umaPessoa || !umDia) && dias.length > 0 && (
        <section className={caixa}>
          <h2 className={titulo}>{umDia ? "O dia" : "Dia a dia"}</h2>
          <Tabela coluna="Dia" linhas={dias.map((d) => ({ ...d, rotulo: nomeDia(d.chave) }))} media={false} ideais={ideais} comTempo={comTempo} comAgendamentos={agendamentos !== null} />
        </section>
      )}

      {/* Qualificação de todos os alôs */}
      <section className={caixa}>
        <h2 className={titulo}>Qualificação dos alôs</h2>
        <p className="mt-0.5 text-[12px] text-stone-400">O que o pré-vendas marcou no 3C Plus em cada um dos {num(t.alos)} alôs.</p>
        {painel.qualificacaoAlos.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Nenhum alô no período.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[12px] text-stone-500">
                <tr className="border-b border-imperium-line">
                  <th className="py-2 text-left font-normal">Qualificação</th>
                  <th className="hidden w-1/3 sm:table-cell" aria-hidden />
                  <th className="py-2 pl-3 text-right font-normal">Alôs</th>
                  <th className="py-2 pl-3 text-right font-normal">%</th>
                  {!umaPessoa &&
                    pessoas.map((p) => (
                      <th key={p.chave} className="py-2 pl-4 text-right font-normal">
                        {p.chave}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {painel.qualificacaoAlos.map((q) => (
                  <tr key={q.nome} className="border-b border-imperium-line/60">
                    <td className="py-2 pr-3 text-stone-100">{q.nome}</td>
                    <td className="hidden sm:table-cell" aria-hidden>
                      <div className="h-2.5" style={{ width: `${(q.ligacoes / painel.qualificacaoAlos[0].ligacoes) * 100}%`, backgroundColor: `rgb(${cor})` }} />
                    </td>
                    <td className="py-2 pl-3 text-right font-semibold text-stone-100">{num(q.ligacoes)}</td>
                    <td className="py-2 pl-3 text-right text-stone-300">{fmtTaxa(q.ligacoes / t.alos)}</td>
                    {!umaPessoa &&
                      pessoas.map((p) => (
                        <td key={p.chave} className="py-2 pl-4 text-right text-stone-300">
                          {num(q.porPessoa[p.chave] ?? 0)}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function Tabela({
  coluna,
  linhas,
  media,
  ideais,
  comTempo,
  comAgendamentos,
}: {
  coluna: string;
  linhas: (LinhaResumo & { rotulo: string })[];
  /** Período de vários dias: mostra o tempo por dia e avisa que os horários são a média. */
  media: boolean;
  ideais: Ideais;
  comTempo: boolean;
  comAgendamentos: boolean;
}) {
  const th = "whitespace-nowrap py-2 pl-4 text-right align-bottom font-normal";
  const td = "whitespace-nowrap py-2 pl-4 text-right align-top";
  const ideal = (v: number | null) => v !== null && <span className="block text-[11px] text-stone-600">ideal {fmtTaxa(v)}</span>;
  const valor = (v: number, base: number, meta: number | null) => (
    <td className={td}>
      <span className="font-semibold text-stone-100">{num(v)}</span>
      <span className="block text-[12px]">
        <Realizada real={taxa(v, base)} ideal={meta} />
      </span>
    </td>
  );
  const duracao = (s: number) => (comTempo && s > 0 ? tempo(s) : "—");
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-[12px] text-stone-500">
          <tr className="border-b border-imperium-line">
            <th className="py-2 text-left align-bottom font-normal">{coluna}</th>
            <th className={th}>Em espera</th>
            <th className={th}>Falando</th>
            {media && <th className={th}>Logado por dia</th>}
            <th className={th}>Primeira{media && <span className="block text-[11px] text-stone-600">média</span>}</th>
            <th className={th}>Última{media && <span className="block text-[11px] text-stone-600">média</span>}</th>
            <th className={th}>Tentativas</th>
            <th className={th}>Alôs{ideal(ideais.alo)}</th>
            <th className={th}>Conexões{ideal(ideais.conexao)}</th>
            <th className={th}>Agendamentos{ideal(ideais.agendamento)}</th>
          </tr>
        </thead>
        <tbody className="tabular-nums text-stone-300">
          {linhas.map((l) => (
            <tr key={l.chave} className="border-b border-imperium-line/60">
              <td className="whitespace-nowrap py-2 align-top text-stone-100">{l.rotulo}</td>
              <td className={td}>{duracao(l.esperando)}</td>
              <td className={td}>{duracao(l.falando)}</td>
              {media && <td className={td}>{duracao(l.dias ? (l.esperando + l.falando) / l.dias : 0)}</td>}
              <td className={td}>{hora(l.primeira)}</td>
              <td className={td}>{hora(l.ultima)}</td>
              <td className={td}>{num(l.ligacoes)}</td>
              {valor(l.alos, l.ligacoes, ideais.alo)}
              {valor(l.conexoes, l.alos, ideais.conexao)}
              {comAgendamentos ? valor(l.agendamentos, l.conexoes, ideais.agendamento) : <td className={td}>—</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
