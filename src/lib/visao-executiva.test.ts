import { describe, expect, it } from "vitest";
import { podeVerResumoComissoes, rotaLiberadaVisaoExecutiva } from "./visao-executiva";

describe("visão executiva sem financeiro", () => {
  it("o Resumo de Comissões é do Diretor, Alan e Guilherme Viana", () => {
    for (const id of ["57ea65cc-27c7-4e68-96ca-fd9b456fe121", "46925b0a-25a2-4703-a1ba-de9df522cc55", "ee440f2c-fc7f-42a0-b0e8-adf0ffc03192"]) expect(podeVerResumoComissoes(id)).toBe(true);
    expect(podeVerResumoComissoes("3ec29ffe-471f-4d5b-bae7-f9cdae8b5c5e")).toBe(false); // Ricássio
    expect(podeVerResumoComissoes(null)).toBe(false);
  });
  it("abre Mural, Dados, Pessoas e o Log de Vendas", () => {
    for (const r of ["/", "/log-vendas", "/negocio", "/pace-negocio", "/esforco-3c", "/auditoria-comercial", "/compromissos", "/metas", "/tv", "/legado", "/auth/signout"]) {
      expect(rotaLiberadaVisaoExecutiva(r), r).toBe(true);
    }
  });
  it("abre só o Resumo de Comissões entre as telas de comissão", () => {
    expect(rotaLiberadaVisaoExecutiva("/resumo-comissoes")).toBe(true);
    expect(rotaLiberadaVisaoExecutiva("/comissao-acropole")).toBe(false);
  });
  it("bloqueia financeiro, comissões e o que não foi liberado, mesmo digitando o endereço", () => {
    for (const r of ["/comissao-negocio", "/comissao", "/auditoria-comissao", "/financeiro-negocio", "/dre-negocios", "/dre", "/fechamento", "/bonus-conduta", "/gestao", "/lancar-vendas", "/leads", "/tarefas", "/forecast", "/weekly", "/parceiros", "/tv/config", "/negocio-secreto", "/pagina-nova"]) {
      expect(rotaLiberadaVisaoExecutiva(r), r).toBe(false);
    }
  });
});
