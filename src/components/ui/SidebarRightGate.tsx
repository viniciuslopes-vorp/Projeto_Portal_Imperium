"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { COOKIE_LATERAL_RECOLHIDA } from "@/lib/lateral-direita";

// Telas onde a lateral direita atrapalha mais do que ajuda — hoje só o
// Kanban de Tarefas, que precisa da largura toda pra caber as 5 colunas
// sem rolagem horizontal (pedido do Diretor, 2026-08-27). `SidebarRight`
// continua sendo um Server Component normal — passado como `children`
// aqui, ele já chega renderizado do servidor; esse componente só decide
// se mostra o slot ou não, conforme a rota atual.
const ROTAS_SEM_SIDEBAR = ["/tarefas", "/leads"];

// Nas demais telas, a própria pessoa recolhe e reabre a lateral; a escolha fica
// num cookie e vale para todas as páginas até ela mudar (2026-12-15).
export default function SidebarRightGate({ children, recolhidaInicial = false }: { children: React.ReactNode; recolhidaInicial?: boolean }) {
  const pathname = usePathname();
  const [recolhida, setRecolhida] = useState(recolhidaInicial);
  const esconder = ROTAS_SEM_SIDEBAR.some((r) => pathname === r || pathname.startsWith(`${r}/`));
  if (esconder) return null;

  function alternar() {
    const nova = !recolhida;
    setRecolhida(nova);
    document.cookie = `${COOKIE_LATERAL_RECOLHIDA}=${nova ? "1" : "0"}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }

  const rotulo = recolhida ? "Mostrar painel lateral" : "Recolher painel lateral";
  return (
    <div className={`relative hidden shrink-0 xl:flex ${recolhida ? "w-10 border-l border-imperium-line bg-imperium-surface" : ""}`}>
      <button
        type="button"
        onClick={alternar}
        aria-expanded={!recolhida}
        aria-controls="lateral-direita"
        aria-label={rotulo}
        title={rotulo}
        className="absolute left-1.5 top-3 z-10 flex h-7 w-7 items-center justify-center rounded border border-imperium-line bg-imperium-surface text-sm leading-none text-stone-400 transition hover:border-gold/50 hover:text-gold-bright"
      >
        <span aria-hidden="true">{recolhida ? "«" : "»"}</span>
      </button>
      <div id="lateral-direita" className={recolhida ? "hidden" : "flex"}>
        {children}
      </div>
    </div>
  );
}
