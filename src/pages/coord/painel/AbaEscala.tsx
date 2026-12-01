import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ChevronRight, History, Plus, Search, X } from "lucide-react";
import type { Celebracao } from "../../../types/escala";
import { aplicarMudanca, useEscalaMensal } from "../../../dados/useEscalaMensal";
import { criarMissa } from "../../../dados/mutacoes";
import { novoIdMissa } from "../../../dados/formato";
import { hojeISO, useAgora } from "../../../utils/datas";
import { normalizar } from "../../../utils/normalizar";
import { Avatar, salvar } from "../ui";
import FormMissa from "./FormMissa";
import { diaCurto, diaLongo, nomesPadres, progressoDe } from "./util";

type Filtro = "todas" | "pendentes" | "vagas" | "funcoes";

const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: "todas", rotulo: "Todas" },
  { id: "pendentes", rotulo: "Pendentes" },
  { id: "vagas", rotulo: "Com vagas" },
  { id: "funcoes", rotulo: "Sem função" },
];

function CartaoMissa({ m, onAbrir }: { m: Celebracao; onAbrir: () => void }) {
  const p = progressoDe(m);
  const pessoas = m.coroinhas.filter((c) => !c.vaga);
  return (
    <button
      type="button"
      onClick={onAbrir}
      className={`flex w-full items-stretch gap-3 rounded-2xl border bg-white p-3 text-left shadow-sm transition active:scale-[0.99] ${
        p.completa ? "border-emerald-100" : p.vagas ? "border-amber-200" : "border-gray-100"
      }`}
    >
      <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F2EDD4]/70 py-2">
        <span className="text-lg font-bold leading-none text-[#535043]">{m.horaLabel}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-gray-800">{m.local.nome}</p>
        <p className="truncate text-xs text-gray-500">{nomesPadres(m) || "Celebrante a definir"}</p>
        {m.observacao && <p className="truncate text-xs italic text-[#8a6d14]">{m.observacao}</p>}
        <div className="mt-2 flex items-center gap-2">
          <div className="flex -space-x-2">
            {pessoas.slice(0, 5).map((c) => (
              <Avatar key={c.k} src={c.foto} nome={c.nome} tamanho={24} />
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {p.vagas > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{p.vagas} vaga{p.vagas > 1 ? "s" : ""}</span>}
            {p.pessoas > 0 && (
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${p.semFuncao ? "bg-gray-100 text-gray-600" : "bg-emerald-50 text-emerald-700"}`}>
                {p.comFuncao}/{p.pessoas} funções
              </span>
            )}
            {p.completa && <CheckCircle2 size={16} className="text-emerald-500" aria-label="Completa" />}
          </div>
        </div>
      </div>
      <ChevronRight size={20} className="shrink-0 self-center text-gray-300" />
    </button>
  );
}

const AbaEscala: React.FC<{ onAbrir: (id: string) => void }> = ({ onAbrir }) => {
  const { missas } = useEscalaMensal();
  const agora = useAgora();
  const hoje = hojeISO(agora);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");
  const [verAnteriores, setVerAnteriores] = useState(false);
  const [criando, setCriando] = useState<string | null>(null);
  const secoes = useRef(new Map<string, HTMLElement>());

  const totais = useMemo(() => {
    const futuras = missas.filter((m) => m.data >= hoje);
    let vagas = 0;
    let semFuncao = 0;
    let pessoas = 0;
    for (const m of futuras) {
      const p = progressoDe(m);
      vagas += p.vagas;
      semFuncao += p.semFuncao;
      pessoas += p.pessoas;
    }
    return { missas: futuras.length, vagas, semFuncao, pessoas };
  }, [missas, hoje]);

  const anteriores = useMemo(() => missas.filter((m) => m.data < hoje).length, [missas, hoje]);

  const filtradas = useMemo(() => {
    const termo = normalizar(busca);
    return missas.filter((m) => {
      if (!verAnteriores && m.data < hoje) return false;
      const p = progressoDe(m);
      if (filtro === "pendentes" && p.completa) return false;
      if (filtro === "vagas" && !p.vagas) return false;
      if (filtro === "funcoes" && !p.semFuncao) return false;
      if (termo) {
        const alvo = normalizar(`${m.local.nome} ${m.localOriginal} ${nomesPadres(m)} ${m.observacao} ${m.coroinhas.map((c) => c.nome).join(" ")}`);
        if (!termo.split(" ").every((t) => alvo.includes(t))) return false;
      }
      return true;
    });
  }, [missas, filtro, busca, verAnteriores, hoje]);

  const grupos = useMemo(() => {
    const mapa = new Map<string, Celebracao[]>();
    for (const m of filtradas) mapa.set(m.data, [...(mapa.get(m.data) ?? []), m]);
    return [...mapa.entries()];
  }, [filtradas]);

  // Faixa de dias para pular direto (todos os dias com missa, não só os filtrados).
  const dias = useMemo(() => {
    const mapa = new Map<string, { total: number; pendentes: number }>();
    for (const m of missas) {
      if (!verAnteriores && m.data < hoje) continue;
      const d = mapa.get(m.data) ?? { total: 0, pendentes: 0 };
      d.total++;
      if (!progressoDe(m).completa) d.pendentes++;
      mapa.set(m.data, d);
    }
    return [...mapa.entries()];
  }, [missas, verAnteriores, hoje]);

  const pular = (data: string) => {
    const el = secoes.current.get(data);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 112, behavior: "smooth" });
  };

  // Volta para o topo ao trocar de filtro.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [filtro]);

  return (
    <div className="pb-20">
      {/* Resumo */}
      <div className="mb-3 grid grid-cols-3 gap-2">
        {[
          { valor: totais.missas, rotulo: "missas a vir", acao: () => setFiltro("todas") },
          { valor: totais.vagas, rotulo: "vagas abertas", acao: () => setFiltro("vagas"), alerta: totais.vagas > 0 },
          { valor: totais.semFuncao, rotulo: "sem função", acao: () => setFiltro("funcoes") },
        ].map((t) => (
          <button key={t.rotulo} type="button" onClick={t.acao} className="rounded-2xl bg-white p-3 text-left shadow-sm active:scale-[0.98]">
            <span className={`block text-2xl font-bold tabular-nums ${t.alerta ? "text-amber-600" : "text-[#535043]"}`}>{t.valor}</span>
            <span className="block text-[11px] font-semibold uppercase leading-tight tracking-wide text-gray-400">{t.rotulo}</span>
          </button>
        ))}
      </div>

      {/* Busca e filtros (fixos no topo) */}
      <div className="sticky top-14 z-30 -mx-4 bg-[#f6f4ec]/95 px-4 pb-2 pt-1 backdrop-blur">
        <label className="mb-2 flex min-h-[44px] items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 focus-within:border-[#D4AF37]">
          <Search size={18} className="text-gray-400" aria-hidden />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar local, padre ou coroinha…" className="w-full bg-transparent text-base outline-none" aria-label="Buscar" />
          {busca && (
            <button type="button" onClick={() => setBusca("")} className="text-gray-400" aria-label="Limpar busca">
              <X size={18} />
            </button>
          )}
        </label>
        <div className="sem-barra -mx-4 flex gap-2 overflow-x-auto px-4">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltro(f.id)}
              className={`min-h-[36px] shrink-0 rounded-full px-4 text-sm font-semibold transition ${filtro === f.id ? "bg-[#535043] text-white" : "bg-white text-[#535043] shadow-sm"}`}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
        {dias.length > 1 && (
          <div className="sem-barra -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1">
            {dias.map(([data, d]) => (
              <button
                key={data}
                type="button"
                onClick={() => pular(data)}
                className={`flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-[11px] font-semibold leading-tight ${
                  data === hoje ? "bg-[#D4AF37] text-[#2f2c22]" : "bg-white text-gray-600 shadow-sm"
                }`}
                aria-label={`Ir para ${diaLongo(data)}`}
              >
                <span className="text-base font-bold">{data.slice(8)}</span>
                <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${d.pendentes ? "bg-amber-500" : "bg-emerald-500"}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      {anteriores > 0 && (
        <button type="button" onClick={() => setVerAnteriores((v) => !v)} className="mb-2 inline-flex min-h-[40px] items-center gap-2 rounded-lg px-2 text-sm font-medium text-[#535043]">
          <History size={16} /> {verAnteriores ? "Ocultar dias anteriores" : `Mostrar dias anteriores (${anteriores})`}
        </button>
      )}

      {grupos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-12 text-center text-gray-500">
          {missas.length === 0 ? (
            <>
              Nenhuma missa no site ainda.
              <br />
              Use a aba <b>Importar</b> ou o botão <b>+</b>.
            </>
          ) : filtro !== "todas" ? (
            <>
              <CheckCircle2 className="mx-auto mb-2 text-emerald-500" /> Nada pendente aqui.
            </>
          ) : (
            "Nenhuma missa encontrada."
          )}
        </div>
      ) : (
        grupos.map(([data, lista]) => (
          <section
            key={data}
            ref={(el) => {
              if (el) secoes.current.set(data, el);
              else secoes.current.delete(data);
            }}
            className="mb-5"
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className={`text-sm font-bold uppercase tracking-wider ${data === hoje ? "text-[#b38f1d]" : "text-gray-500"}`}>
                {data === hoje ? "Hoje · " : ""}
                {diaCurto(data)}
              </h2>
              <button type="button" onClick={() => setCriando(data)} className="flex h-9 items-center gap-1 rounded-full px-2 text-xs font-semibold text-[#535043]" aria-label={`Nova missa em ${diaLongo(data)}`}>
                <Plus size={14} /> missa
              </button>
            </div>
            <div className="space-y-2">
              {lista.map((m) => (
                <CartaoMissa key={m.id} m={m} onAbrir={() => onAbrir(m.id)} />
              ))}
            </div>
          </section>
        ))
      )}

      {/* Botão flutuante: nova missa */}
      <button
        type="button"
        onClick={() => setCriando(hoje)}
        className="fixed bottom-[calc(72px+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-[#535043] pl-4 pr-5 font-semibold text-white shadow-xl shadow-black/20 active:scale-95"
      >
        <Plus size={22} /> Nova missa
      </button>

      <FormMissa
        aberto={criando !== null}
        dataInicial={criando ?? undefined}
        onFechar={() => setCriando(null)}
        onSalvar={(dados, vagas) => {
          const id = novoIdMissa();
          setCriando(null);
          salvar(aplicarMudanca(criarMissa(dados, vagas, id)), "Missa criada");
          onAbrir(id);
        }}
      />
    </div>
  );
};

export default AbaEscala;
