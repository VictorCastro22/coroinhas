import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  FileText,
  GitCompareArrows,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import { aplicarMudanca, estadoAtual, salvarBackup, useEscalaMensal } from "../../../dados/useEscalaMensal";
import { mesclarImportacao, type ModoImportacao, type ResumoMescla } from "../../../dados/mutacoes";
import { CADASTRO, IGNORAR, type EscolhasManuais, type Identificacao } from "../../../dados/resolver";
import { lerItensPdf, type ItemPdf } from "../../../importacao/layout";
import { lerTextoEscala } from "../../../importacao/texto";
import { combinarLeituras, identificarEscala, lerJsonEscala, paraMissasBrutasImportadas } from "../../../importacao/montar";
import { MESES, NOME_ORIGEM, type ResultadoLeitura } from "../../../importacao/tipos";
import { lerData } from "../../../dados/leitura";
import { Avatar, avisar, btn, campo, confirmar } from "../ui";
import { diaCurto } from "./util";

interface Fonte {
  id: number;
  nome: string;
  tipo: "pdf" | "texto";
  itens?: ItemPdf[];
  texto?: string;
  resultado: ResultadoLeitura;
}

const NOMES_MES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

const STATUS: Record<Identificacao["status"], { rotulo: string; cor: string }> = {
  reconhecido: { rotulo: "Reconhecido", cor: "bg-emerald-50 text-emerald-700" },
  manual: { rotulo: "Escolhido", cor: "bg-sky-50 text-sky-700" },
  ambiguo: { rotulo: "Ambíguo", cor: "bg-amber-100 text-amber-800" },
  homonimo: { rotulo: "Homônimo", cor: "bg-amber-100 text-amber-800" },
  nao_cadastrado: { rotulo: "Fora do cadastro", cor: "bg-gray-100 text-gray-600" },
  ignorado: { rotulo: "Ignorado", cor: "bg-red-50 text-red-600" },
};

function lerConteudoTexto(texto: string, ref: { mes?: number; ano?: number }): ResultadoLeitura {
  const t = texto.trim();
  return t.startsWith("[") || t.startsWith("{") || /coroinhas_escalados/.test(t) ? lerJsonEscala(t) : lerTextoEscala(t, ref);
}

function proximoMes(): { mes: number; ano: number } {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  return { mes: d.getMonth() + 1, ano: d.getFullYear() };
}

const AbaImportar: React.FC<{ onConcluir: () => void }> = ({ onConcluir }) => {
  const { missasBrutas, missas: missasAtuais } = useEscalaMensal();
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [lendo, setLendo] = useState(0);
  const [colando, setColando] = useState(false);
  const [textoColado, setTextoColado] = useState("");
  const [ref, setRef] = useState(proximoMes);
  const [escolhas, setEscolhas] = useState<EscolhasManuais>({});
  const [etapa, setEtapa] = useState<"fontes" | "revisao" | "pronto">("fontes");
  const [modo, setModo] = useState<ModoImportacao>("mesclar");
  const [limparAntigas, setLimparAntigas] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [resultado, setResultado] = useState<ResumoMescla | null>(null);
  const [verTodosNomes, setVerTodosNomes] = useState(false);
  const [diaAberto, setDiaAberto] = useState<string | null>(null);
  const seq = useRef(0);
  const inputArquivo = useRef<HTMLInputElement>(null);

  /* ----------------------------- leitura ----------------------------- */

  const adicionarArquivos = async (lista: FileList | null) => {
    if (!lista?.length) return;
    for (const arquivo of Array.from(lista)) {
      setLendo((n) => n + 1);
      try {
        const ehPdf = arquivo.type === "application/pdf" || /\.pdf$/i.test(arquivo.name);
        if (ehPdf) {
          const { extrairItensPdf } = await import("../../../importacao/pdf");
          const itens = await extrairItensPdf(arquivo);
          if (!itens.length) throw new Error("O PDF não tem texto (é uma imagem escaneada?). Cole o texto ou envie o PDF original.");
          const resultado = lerItensPdf(itens, ref);
          setFontes((f) => [...f, { id: ++seq.current, nome: arquivo.name, tipo: "pdf", itens, resultado }]);
          if (resultado.ano && resultado.mes) setRef({ mes: resultado.mes, ano: resultado.ano });
        } else {
          const texto = await arquivo.text();
          setFontes((f) => [...f, { id: ++seq.current, nome: arquivo.name, tipo: "texto", texto, resultado: lerConteudoTexto(texto, ref) }]);
        }
      } catch (e) {
        console.error(e);
        avisar(`${arquivo.name}: ${(e as Error).message || "não foi possível ler o arquivo."}`, "erro");
      } finally {
        setLendo((n) => n - 1);
      }
    }
    if (inputArquivo.current) inputArquivo.current.value = "";
  };

  const lerColado = () => {
    if (!textoColado.trim()) return;
    const resultado = lerConteudoTexto(textoColado, ref);
    if (!resultado.missas.length) {
      avisar("Não encontrei nenhuma missa nesse texto.", "erro");
      return;
    }
    setFontes((f) => [...f, { id: ++seq.current, nome: resultado.origem === "json" ? "JSON colado" : "Texto colado", tipo: "texto", texto: textoColado, resultado }]);
    setTextoColado("");
    setColando(false);
  };

  // Ao mudar o mês de referência, relê fontes que não tinham o mês escrito.
  const mudarRef = (novo: { mes: number; ano: number }) => {
    setRef(novo);
    setFontes((lista) =>
      lista.map((f) => {
        if (f.resultado.origem === "json") return f;
        const comMes = !!f.resultado.ano && !f.resultado.avisos.some((a) => a.startsWith("Não encontrei o mês"));
        if (comMes && f.tipo === "pdf") return f;
        return { ...f, resultado: f.tipo === "pdf" && f.itens ? lerItensPdf(f.itens, novo) : lerConteudoTexto(f.texto ?? "", novo) };
      }),
    );
  };

  /* ---------------------------- combinação ---------------------------- */

  const combinada = useMemo(() => combinarLeituras(fontes.map((f) => f.resultado)), [fontes]);
  const ident = useMemo(() => identificarEscala(combinada.missas, escolhas), [combinada, escolhas]);
  const novas = useMemo(() => paraMissasBrutasImportadas(combinada.missas, ident), [combinada, ident]);

  const periodo = useMemo(() => {
    const datas = novas.map((m) => m.data).sort();
    return { inicio: datas[0], fim: datas[datas.length - 1] };
  }, [novas]);

  const previa = useMemo(
    () => mesclarImportacao(missasBrutas, novas, { modo, removerAntesDe: limparAntigas ? periodo.inicio : undefined }),
    [missasBrutas, novas, modo, limparAntigas, periodo],
  );

  const contagemNomes = useMemo(() => {
    const mapa = new Map<string, number>();
    combinada.missas.forEach((m) => m.nomes.forEach((n) => mapa.set(n, (mapa.get(n) ?? 0) + 1)));
    return mapa;
  }, [combinada]);

  const identificacoes = useMemo(() => {
    const ordem: Identificacao["status"][] = ["ambiguo", "homonimo", "nao_cadastrado", "ignorado", "manual", "reconhecido"];
    return [...ident.values()].sort((a, b) => ordem.indexOf(a.status) - ordem.indexOf(b.status) || a.nomeCompleto.localeCompare(b.nomeCompleto, "pt-BR"));
  }, [ident]);
  const problemas = identificacoes.filter((i) => ["ambiguo", "homonimo", "nao_cadastrado"].includes(i.status));

  const stats = useMemo(() => {
    let pessoas = 0;
    let vagas = 0;
    for (const m of novas) for (const e of m.coroinhas_escalados) {
      if (e.vaga) vagas++;
      else pessoas++;
    }
    return { missas: novas.length, pessoas, vagas, reconhecidos: identificacoes.filter((i) => i.id).length, nomes: identificacoes.filter((i) => i.status !== "ignorado").length };
  }, [novas, identificacoes]);

  const porDia = useMemo(() => {
    const mapa = new Map<string, typeof novas>();
    for (const m of novas) mapa.set(m.data, [...(mapa.get(m.data) ?? []), m]);
    return [...mapa.entries()];
  }, [novas]);

  /* ---------------------------- publicação ---------------------------- */

  const publicar = async () => {
    const funcoesAtuais = missasAtuais.reduce((n, m) => n + m.coroinhas.filter((c) => c.funcao).length, 0);
    const ok = await confirmar({
      titulo: "Publicar a escala no site?",
      texto: (
        <div className="space-y-2">
          <p>
            {modo === "mesclar" ? (
              <>
                <b>{previa.resumo.novas}</b> missa(s) nova(s), <b>{previa.resumo.atualizadas}</b> atualizada(s) e <b>{previa.resumo.mantidas}</b> mantida(s).
                {previa.resumo.funcoesPreservadas > 0 && <> {previa.resumo.funcoesPreservadas} função(ões) já atribuída(s) serão preservadas.</>}
              </>
            ) : (
              <>
                <b>{previa.resumo.removidas}</b> missa(s) do site serão apagadas e <b>{previa.resumo.novas}</b> gravada(s).
                {funcoesAtuais > 0 && <span className="text-red-600"> As funções já atribuídas nesse período serão perdidas.</span>}
              </>
            )}
          </p>
          <p className="text-gray-500">Uma cópia de segurança da escala atual é salva antes.</p>
        </div>
      ),
      confirmar: "Publicar",
      perigo: modo === "substituir",
    });
    if (!ok) return;

    setPublicando(true);
    try {
      if (estadoAtual().missasBrutas.length) {
        try {
          await salvarBackup(`Antes de importar ${fontes.map((f) => f.nome).join(" + ")}`);
        } catch (e) {
          console.error(e);
          const seguir = await confirmar({
            titulo: "Não consegui salvar a cópia de segurança",
            texto: "Verifique a internet. Deseja publicar mesmo assim?",
            confirmar: "Publicar sem cópia",
            perigo: true,
          });
          if (!seguir) return;
        }
      }
      const saida: { resumo: ResumoMescla | null } = { resumo: null };
      const opcoes = { modo, removerAntesDe: limparAntigas ? periodo.inicio : undefined };
      await aplicarMudanca((atuais) => {
        const r = mesclarImportacao(atuais, novas, opcoes);
        saida.resumo = r.resumo;
        return r.lista;
      });
      setResultado(saida.resumo);
      setEtapa("pronto");
      window.scrollTo({ top: 0 });
    } catch (e) {
      avisar((e as Error).message, "erro");
    } finally {
      setPublicando(false);
    }
  };

  const recomecar = () => {
    setFontes([]);
    setEscolhas({});
    setResultado(null);
    setEtapa("fontes");
    setModo("mesclar");
    setLimparAntigas(false);
  };

  /* ------------------------------- telas ------------------------------ */

  if (etapa === "pronto" && resultado) {
    const r: ResumoMescla = resultado;
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
        <CheckCircle2 size={56} className="mx-auto text-emerald-500" />
        <h2 className="mt-3 font-playfair text-2xl font-bold text-[#535043]">Escala publicada!</h2>
        <p className="mt-2 text-sm text-gray-600">
          {r.novas} nova(s) · {r.atualizadas} atualizada(s) · {r.mantidas} mantida(s)
          {r.removidas > 0 && <> · {r.removidas} removida(s)</>}
        </p>
        {r.funcoesPreservadas > 0 && <p className="mt-1 text-sm text-emerald-700">{r.funcoesPreservadas} função(ões) preservada(s).</p>}
        {r.saidas.length > 0 && (
          <div className="mt-4 rounded-2xl bg-amber-50 p-3 text-left text-sm text-amber-900">
            <p className="font-semibold">Saíram da escala (não estão mais no PDF):</p>
            <p>{r.saidas.join(", ")}</p>
          </div>
        )}
        <p className="mt-4 text-sm text-gray-500">Agora o Kauan e os mestres já podem atribuir as funções pelo celular.</p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <button type="button" className={`${btn.base} ${btn.primario}`} onClick={onConcluir}>
            Ver a escala
          </button>
          <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={recomecar}>
            Nova importação
          </button>
        </div>
      </div>
    );
  }

  if (etapa === "revisao") {
    return (
      <div className="space-y-3 pb-28">
        <button type="button" onClick={() => setEtapa("fontes")} className={`${btn.base} ${btn.fantasma} -ml-2 px-2`}>
          <ArrowLeft size={18} /> Voltar às fontes
        </button>

        <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["Missas", stats.missas],
            ["Escalas", stats.pessoas],
            ["Vagas abertas", stats.vagas],
            ["Reconhecidos", `${stats.reconhecidos}/${stats.nomes}`],
          ].map(([r, v]) => (
            <div key={r} className="rounded-2xl bg-white p-3 shadow-sm">
              <p className="text-2xl font-bold tabular-nums text-[#535043]">{v}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{r}</p>
            </div>
          ))}
        </section>
        <p className="px-1 text-xs text-gray-500">
          Período: {periodo.inicio && diaCurto(periodo.inicio)} a {periodo.fim && diaCurto(periodo.fim)} · Todos entram <b>sem função</b>, prontos para o Kauan.
        </p>

        {/* Divergências entre os PDFs */}
        {combinada.divergencias.length > 0 && (
          <details className="group rounded-2xl bg-white shadow-sm" open={combinada.divergencias.length <= 8}>
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-2 px-4 font-semibold text-[#535043]">
              <GitCompareArrows size={18} /> Cruzamento dos PDFs ({combinada.divergencias.length})
              <ChevronDown size={18} className="ml-auto transition group-open:rotate-180" />
            </summary>
            <ul className="space-y-1.5 px-4 pb-4 text-sm text-gray-700">
              {combinada.divergencias.map((d, i) => (
                <li key={i} className={`rounded-lg px-3 py-2 ${d.tipo === "pessoa-so-no-dia" || d.tipo === "celebrante" ? "bg-amber-50" : "bg-gray-50"}`}>
                  {d.texto}
                </li>
              ))}
            </ul>
          </details>
        )}

        {combinada.avisos.length > 0 && (
          <details className="group rounded-2xl bg-white shadow-sm">
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-2 px-4 font-semibold text-amber-800">
              <AlertTriangle size={18} /> Avisos de leitura ({combinada.avisos.length})
              <ChevronDown size={18} className="ml-auto transition group-open:rotate-180" />
            </summary>
            <ul className="list-disc space-y-1 px-8 pb-4 text-sm text-gray-700">
              {combinada.avisos.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </details>
        )}

        {/* Nomes */}
        <section className="rounded-2xl bg-white shadow-sm">
          <div className="flex items-center gap-2 px-4 pt-4">
            <UserCheck size={18} className="text-[#535043]" />
            <h3 className="font-semibold text-[#535043]">Nomes × cadastro</h3>
            <span className="ml-auto text-xs text-gray-400">{problemas.length ? `${problemas.length} para conferir` : "tudo certo"}</span>
          </div>
          <p className="px-4 pb-2 pt-1 text-xs text-gray-500">
            No site aparece o nome curto do cadastro (src/dados/coroinhas.ts). Quem não for reconhecido aparece com o nome completo.
          </p>
          <ul className="divide-y divide-gray-100">
            {(verTodosNomes ? identificacoes : problemas).map((i) => {
              const valor = escolhas[i.nomeCompleto] === undefined ? "" : escolhas[i.nomeCompleto] === null ? "__completo__" : (escolhas[i.nomeCompleto] as string);
              return (
                <li key={i.nomeCompleto} className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={i.foto} nome={i.nomeExibicao} tamanho={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-800">{i.nomeCompleto}</p>
                      <p className="truncate text-xs text-gray-500">
                        → <b>{i.status === "ignorado" ? "descartado" : i.nomeExibicao}</b> · {contagemNomes.get(i.nomeCompleto) ?? 0} escala(s)
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS[i.status].cor}`}>{STATUS[i.status].rotulo}</span>
                  </div>
                  <select
                    className={`${campo} mt-2 min-h-[44px] text-sm`}
                    value={valor}
                    aria-label={`Vincular ${i.nomeCompleto}`}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEscolhas((x) => {
                        const n = { ...x };
                        if (v === "") delete n[i.nomeCompleto];
                        else n[i.nomeCompleto] = v === "__completo__" ? null : v;
                        return n;
                      });
                    }}
                  >
                    <option value="">Automático{i.candidatos[0] ? ` (sugestão: ${i.candidatos[0].nome})` : ""}</option>
                    <option value="__completo__">Manter nome completo (não vincular)</option>
                    <option value={IGNORAR}>Ignorar — não é um coroinha (erro de leitura)</option>
                    {i.candidatos.length > 0 && (
                      <optgroup label="Sugestões">
                        {i.candidatos.slice(0, 4).map((c) => (
                          <option key={`s${c.id}`} value={c.id}>
                            {c.nome}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Cadastro">
                      {CADASTRO.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => setVerTodosNomes((v) => !v)} className="min-h-[48px] w-full border-t border-gray-100 text-sm font-semibold text-[#535043]">
            {verTodosNomes ? "Mostrar só os que precisam de atenção" : `Ver todos os ${identificacoes.length} nomes`}
          </button>
        </section>

        {/* Prévia por dia */}
        <section className="rounded-2xl bg-white shadow-sm">
          <h3 className="flex items-center gap-2 px-4 pt-4 font-semibold text-[#535043]">
            <FileText size={18} /> Prévia por dia
          </h3>
          <ul className="divide-y divide-gray-100 pt-2">
            {porDia.map(([data, lista]) => (
              <li key={data}>
                <button type="button" onClick={() => setDiaAberto((d) => (d === data ? null : data))} className="flex min-h-[48px] w-full items-center gap-2 px-4 text-left text-sm">
                  <span className="font-semibold text-gray-700">{diaCurto(data)}</span>
                  <span className="text-gray-400">· {lista.length} missa(s)</span>
                  {lista.some((m) => m.coroinhas_escalados.some((e) => e.vaga)) && <span className="h-2 w-2 rounded-full bg-amber-400" aria-label="Tem vagas" />}
                  <ChevronDown size={16} className={`ml-auto text-gray-400 transition ${diaAberto === data ? "rotate-180" : ""}`} />
                </button>
                {diaAberto === data && (
                  <ul className="space-y-2 px-4 pb-3">
                    {lista.map((m) => {
                      const vagas = m.coroinhas_escalados.filter((e) => e.vaga).length;
                      return (
                        <li key={m.id} className="rounded-xl bg-gray-50 p-3 text-sm">
                          <p className="font-semibold text-gray-800">
                            {m.horario} · {m.local} <span className="font-normal text-gray-500">· {m.padre}</span>
                          </p>
                          {m.observacao && <p className="text-xs italic text-[#8a6d14]">{m.observacao}</p>}
                          {m.nota && <p className="text-xs text-amber-700">Nota: {m.nota}</p>}
                          <p className="mt-1 text-gray-600">
                            {m.coroinhas_escalados
                              .filter((e) => !e.vaga)
                              .map((e) => e.nome)
                              .join(", ") || "—"}
                            {vagas > 0 && <span className="ml-1 font-semibold text-amber-700">+ {vagas} vaga(s)</span>}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Como gravar */}
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-[#535043]">
            <ShieldCheck size={18} /> Como gravar no site
          </h3>
          <div className="grid gap-2">
            {(
              [
                ["mesclar", "Mesclar (recomendado)", "Atualiza as missas iguais (dia + hora + local) mantendo as funções e quem os mestres já colocaram nas vagas. Missas que só existem no site continuam."],
                ["substituir", "Substituir o período", `Apaga as missas do site entre ${periodo.inicio ? diaCurto(periodo.inicio) : "…"} e ${periodo.fim ? diaCurto(periodo.fim) : "…"} e grava as do PDF. Funções atribuídas nesse período se perdem.`],
              ] as const
            ).map(([id, titulo, texto]) => (
              <label key={id} className={`flex cursor-pointer gap-3 rounded-2xl border p-3 ${modo === id ? "border-[#535043] bg-[#F2EDD4]/50" : "border-gray-200"}`}>
                <input type="radio" name="modo" checked={modo === id} onChange={() => setModo(id)} className="mt-1 h-5 w-5 accent-[#535043]" />
                <span>
                  <span className="block font-semibold text-gray-800">{titulo}</span>
                  <span className="block text-xs text-gray-500">{texto}</span>
                </span>
              </label>
            ))}
            {missasBrutas.some((m) => {
              const d = lerData(m.data);
              return d && periodo.inicio && d < periodo.inicio;
            }) && (
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-gray-200 p-3">
                <input type="checkbox" checked={limparAntigas} onChange={(e) => setLimparAntigas(e.target.checked)} className="mt-1 h-5 w-5 accent-[#535043]" />
                <span>
                  <span className="block font-semibold text-gray-800">Apagar missas anteriores a {periodo.inicio && diaCurto(periodo.inicio)}</span>
                  <span className="block text-xs text-gray-500">Deixa o documento enxuto. Só marque depois que o mês anterior terminar.</span>
                </span>
              </label>
            )}
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Resultado: {previa.resumo.novas} nova(s), {previa.resumo.atualizadas} atualizada(s), {previa.resumo.mantidas} mantida(s)
            {previa.resumo.removidas > 0 && `, ${previa.resumo.removidas} removida(s)`}
            {previa.resumo.funcoesPreservadas > 0 && ` · ${previa.resumo.funcoesPreservadas} função(ões) preservada(s)`}.
          </p>
        </section>

        <div className="pb-safe fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-40 border-t border-gray-200 bg-white/95 p-3 backdrop-blur">
          <div className="mx-auto max-w-3xl">
            <button type="button" disabled={publicando || !novas.length} onClick={() => void publicar()} className={`${btn.base} ${btn.primario} min-h-[52px] w-full text-base`}>
              {publicando ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
              {publicando ? "Publicando…" : `Publicar ${stats.missas} missas`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* Etapa 1: fontes */
  return (
    <div className="space-y-3">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-playfair text-xl font-bold text-[#535043]">Importar escala</h2>
        <p className="mt-1 text-sm text-gray-600">
          Envie o PDF <b>por dia</b> (traz as vagas “A definir”) e, se tiver, também o <b>por coroinha</b> — o site cruza os dois e corrige o que um deles perdeu.
        </p>

        <button
          type="button"
          onClick={() => inputArquivo.current?.click()}
          className="mt-4 flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D4AF37] bg-[#F2EDD4]/40 px-4 text-[#535043] transition active:scale-[0.99]"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void adicionarArquivos(e.dataTransfer.files);
          }}
        >
          {lendo > 0 ? <Loader2 size={28} className="animate-spin" /> : <Upload size={28} />}
          <span className="font-semibold">{lendo > 0 ? "Lendo PDF…" : "Escolher PDF(s)"}</span>
          <span className="text-xs text-gray-500">PDF, .txt ou .json · pode escolher vários</span>
        </button>
        <input ref={inputArquivo} type="file" accept="application/pdf,.pdf,.txt,.json,text/plain,application/json" multiple hidden onChange={(e) => void adicionarArquivos(e.target.files)} />

        <button type="button" onClick={() => setColando((c) => !c)} className={`${btn.base} ${btn.fantasma} mt-2 w-full`}>
          <ClipboardPaste size={18} /> Colar texto ou JSON
        </button>
        {colando && (
          <div className="mt-2 space-y-2">
            <textarea
              className={`${campo} min-h-[180px] py-2 font-mono text-xs`}
              value={textoColado}
              onChange={(e) => setTextoColado(e.target.value)}
              placeholder={"Cole aqui o texto copiado do PDF (por dia ou por coroinha)\nou o JSON antigo do site: [ { \"data\": …, \"horario\": … } ]"}
            />
            <p className="text-xs text-gray-500">Texto copiado perde as colunas: confira a prévia com atenção. Sempre que puder, envie o PDF.</p>
            <button type="button" onClick={lerColado} disabled={!textoColado.trim()} className={`${btn.base} ${btn.primario} w-full`}>
              Ler texto
            </button>
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-4 shadow-sm">
        <span className="text-sm font-semibold text-gray-700">Mês de referência</span>
        <span className="text-xs text-gray-500">(usado quando a fonte não diz o mês; “01/01” vira o ano seguinte)</span>
        <div className="grid w-full grid-cols-[1fr_7rem] gap-2">
          <select className={campo} value={ref.mes} onChange={(e) => mudarRef({ ...ref, mes: Number(e.target.value) })} aria-label="Mês">
            {MESES.map((_, i) => (
              <option key={i} value={i + 1}>
                {NOMES_MES[i]}
              </option>
            ))}
          </select>
          <input type="number" inputMode="numeric" className={campo} value={ref.ano} min={2024} max={2100} onChange={(e) => mudarRef({ ...ref, ano: Number(e.target.value) || ref.ano })} aria-label="Ano" />
        </div>
      </section>

      {fontes.length > 0 && (
        <section className="space-y-2">
          {fontes.map((f) => (
            <div key={f.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2EDD4] text-[#535043]">
                <FileText size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-800">{f.nome}</p>
                <p className="text-xs text-gray-500">
                  {NOME_ORIGEM[f.resultado.origem]}
                  {f.resultado.mes && f.resultado.ano ? ` · ${NOMES_MES[f.resultado.mes - 1]} de ${f.resultado.ano}` : ""} · {f.resultado.missas.length} missa(s)
                  {f.resultado.totaisAnunciados && ` · ${Object.keys(f.resultado.totaisAnunciados).length} coroinhas`}
                  {f.resultado.avisos.length > 0 && <span className="text-amber-700"> · {f.resultado.avisos.length} aviso(s)</span>}
                </p>
              </div>
              <button type="button" onClick={() => setFontes((l) => l.filter((x) => x.id !== f.id))} className="flex h-11 w-11 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100" aria-label={`Remover ${f.nome}`}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => (setEtapa("revisao"), window.scrollTo({ top: 0 }))} disabled={!novas.length} className={`${btn.base} ${btn.primario} min-h-[52px] w-full text-base`}>
            Revisar {novas.length} missa(s) →
          </button>
        </section>
      )}

      <section className="rounded-2xl border border-dashed border-gray-300 p-4 text-xs leading-relaxed text-gray-500">
        <p className="mb-1 font-semibold text-gray-600">O que o importador faz sozinho</p>
        Locais abreviados viram o nome oficial (Divino → Divino Espírito Santo, Candeias → N. Sra. das Candeias…); “Pe.”, “Fr.” e “Diác.” viram Padre,
        Frei e Diácono; “A definir (3)” vira 3 vagas editáveis; observações como Natal e Primeira Eucaristia são mantidas; avisos de exceção de limite
        ficam só para a coordenação; nomes completos são trocados pelo nome curto do cadastro.
      </section>
    </div>
  );
};

export default AbaImportar;
