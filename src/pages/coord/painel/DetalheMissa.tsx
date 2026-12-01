import { useState } from "react";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Copy, MapPin, MoreVertical, Pencil, Plus, Repeat, Sparkles, StickyNote, Trash2, UserMinus, UserPlus, Users } from "lucide-react";
import type { Celebracao, CoroinhaEscalado } from "../../../types/escala";
import { aplicarMudanca, useEscalaMensal } from "../../../dados/useEscalaMensal";
import {
  adicionarCoroinha,
  adicionarVagas,
  criarMissa,
  editarMissa,
  excluirMissa,
  liberarPosicao,
  moverPosicao,
  preencherPosicao,
  removerPosicao,
  type PessoaEscolhida,
} from "../../../dados/mutacoes";
import { novoIdMissa } from "../../../dados/formato";
import { Avatar, avisar, btn, confirmar, Folha, salvar } from "../ui";
import FolhaFuncao from "./FolhaFuncao";
import SeletorCoroinha from "./SeletorCoroinha";
import FormMissa from "./FormMissa";
import { diaLongo, distanciaMin, mesmasDoDia, nomesPadres, progressoDe } from "./util";

interface Props {
  missa: Celebracao;
  onVoltar: () => void;
  onAbrir: (id: string) => void;
}

type Seletor = { modo: "adicionar" } | { modo: "posicao"; k: string; titulo: string } | null;

const DetalheMissa: React.FC<Props> = ({ missa, onVoltar, onAbrir }) => {
  const { missas } = useEscalaMensal();
  const [funcaoK, setFuncaoK] = useState<string | null>(null);
  const [seletor, setSeletor] = useState<Seletor>(null);
  const [acoesK, setAcoesK] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [editando, setEditando] = useState(false);

  const p = progressoDe(missa);
  const acoes = missa.coroinhas.find((c) => c.k === acoesK) ?? null;
  const pessoas = missa.coroinhas.filter((c) => !c.vaga);
  const primeiroSemFuncao = pessoas.find((c) => !c.funcao) ?? pessoas[0];

  const escolherPessoa = (pessoa: PessoaEscolhida) => {
    if (!seletor) return;
    if (seletor.modo === "adicionar") salvar(aplicarMudanca(adicionarCoroinha(missa.id, pessoa)), `${pessoa.nome} adicionado(a)`);
    else salvar(aplicarMudanca(preencherPosicao(missa.id, seletor.k, pessoa)), `${pessoa.nome} escalado(a)`);
    setSeletor(null);
  };

  const remover = async (c: CoroinhaEscalado) => {
    setAcoesK(null);
    const ok = await confirmar({
      titulo: c.vaga ? "Remover esta vaga?" : `Remover ${c.nome}?`,
      texto: c.vaga ? "A missa ficará com uma vaga a menos." : "A posição some da missa. Para manter o lugar, use “Deixar vaga em aberto”.",
      confirmar: "Remover",
      perigo: true,
    });
    if (ok) salvar(aplicarMudanca(removerPosicao(missa.id, c.k)), "Removido");
  };

  const apagarMissa = async () => {
    setMenu(false);
    const ok = await confirmar({
      titulo: "Excluir esta missa?",
      texto: (
        <>
          <b>{diaLongo(missa.data)}, {missa.horaLabel}</b> em {missa.local.nome}
          {p.pessoas > 0 && <> — com {p.pessoas} coroinha(s) escalado(s)</>}. Essa ação não pode ser desfeita.
        </>
      ),
      confirmar: "Excluir missa",
      perigo: true,
    });
    if (!ok) return;
    onVoltar();
    salvar(aplicarMudanca(excluirMissa(missa.id)), "Missa excluída");
  };

  const duplicar = () => {
    setMenu(false);
    const id = novoIdMissa();
    const dados = { data: missa.data, hora: missa.hora, local: missa.local.conhecido ? missa.local.nome : missa.localOriginal, padre: nomesPadres(missa), observacao: missa.observacao, nota: missa.nota };
    salvar(aplicarMudanca(criarMissa(dados, missa.coroinhas.length, id)), "Cópia criada (sem coroinhas) — ajuste o horário");
    onAbrir(id);
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#f6f4ec]">
      {/* Barra superior */}
      <header className="flex h-14 shrink-0 items-center gap-1 border-b border-black/5 bg-white px-1 shadow-sm">
        <button type="button" onClick={onVoltar} className="flex h-11 w-11 items-center justify-center rounded-full text-[#535043] hover:bg-gray-100" aria-label="Voltar">
          <ArrowLeft size={22} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-[#535043]">
            {missa.horaLabel} · {missa.local.nome}
          </p>
          <p className="truncate text-xs text-gray-500">{diaLongo(missa.data)}</p>
        </div>
        <button type="button" onClick={() => setMenu(true)} className="flex h-11 w-11 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100" aria-label="Mais opções">
          <MoreVertical size={22} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-3 p-4 pb-32">
          {/* Dados da missa */}
          <section className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex -space-x-3">
                {missa.padres.slice(0, 2).map((pd) => (
                  <Avatar key={pd.chave} src={pd.foto} nome={pd.nome} tamanho={48} />
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-gray-800">{nomesPadres(missa) || "Celebrante a definir"}</p>
                <a href={missa.local.mapa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-gray-600 underline-offset-2 hover:underline">
                  <MapPin size={14} className="text-red-500" /> {missa.local.nome}
                </a>
                {missa.observacao && <p className="mt-1 text-sm italic text-[#8a6d14]">{missa.observacao}</p>}
              </div>
              <button type="button" onClick={() => setEditando(true)} className={`${btn.base} ${btn.fantasma} -mr-2 -mt-2 px-3`} aria-label="Editar dados da missa">
                <Pencil size={18} />
              </button>
            </div>
            {missa.nota && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <StickyNote size={16} className="mt-0.5 shrink-0" /> {missa.nota}
              </p>
            )}
          </section>

          {/* Progresso */}
          <section className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-700">
                {p.comFuncao}/{p.pessoas} com função
                {p.vagas > 0 && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{p.vagas} vaga(s)</span>}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${p.pessoas ? (p.comFuncao / p.pessoas) * 100 : 0}%` }} />
              </div>
            </div>
            {pessoas.length > 0 && (
              <button type="button" onClick={() => setFuncaoK(primeiroSemFuncao.k)} className={`${btn.base} ${btn.dourado} shrink-0`}>
                <Sparkles size={18} /> Atribuir
              </button>
            )}
          </section>

          {/* Coroinhas */}
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <h2 className="flex items-center gap-2 border-b border-gray-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">
              <Users size={14} /> Coroinhas ({missa.coroinhas.length})
            </h2>
            {missa.coroinhas.length === 0 && <p className="px-4 py-8 text-center text-sm text-gray-500">Ninguém escalado ainda.</p>}
            <ul className="divide-y divide-gray-100">
              {missa.coroinhas.map((c) => {
                const choque = !c.vaga && mesmasDoDia(missas, c.chave, missa.data, missa.id).find((m) => distanciaMin(m, missa) < 90);
                return (
                  <li key={c.k} className="flex items-center gap-2 py-2 pl-3 pr-1">
                    <button
                      type="button"
                      className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 text-left"
                      onClick={() => (c.vaga ? setSeletor({ modo: "posicao", k: c.k, titulo: "Preencher vaga" }) : setAcoesK(c.k))}
                    >
                      <Avatar src={c.foto} nome={c.nome} tamanho={44} vaga={c.vaga} />
                      <span className="min-w-0">
                        <span className={`block truncate font-semibold ${c.vaga ? "text-amber-700" : "text-gray-800"}`} title={c.nomeOriginal}>
                          {c.vaga ? "Vaga em aberto" : c.nome}
                        </span>
                        {c.vaga ? (
                          <span className="block text-xs font-medium text-amber-600">Toque para escolher o coroinha</span>
                        ) : choque ? (
                          <span className="flex items-center gap-1 text-xs font-semibold text-red-600">
                            <AlertTriangle size={12} /> Também às {choque.horaLabel} ({choque.local.nome})
                          </span>
                        ) : !c.cadastrado ? (
                          <span className="block text-xs text-gray-400">Fora do cadastro</span>
                        ) : null}
                      </span>
                    </button>
                    {c.vaga ? (
                      <button type="button" onClick={() => setAcoesK(c.k)} className="flex h-11 w-11 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100" aria-label="Opções da vaga">
                        <MoreVertical size={18} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setFuncaoK(c.k)}
                        className={`flex min-h-[40px] max-w-[48%] shrink-0 items-center gap-1 rounded-full px-3 text-sm font-semibold transition active:scale-95 ${
                          c.funcao ? "bg-[#535043] text-white" : "border border-dashed border-[#535043]/40 text-[#535043]/70"
                        }`}
                      >
                        <span className="truncate">{c.funcao || "Função"}</span>
                        <ChevronDown size={14} className="shrink-0" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="grid grid-cols-2 gap-2 border-t border-gray-100 p-3">
              <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={() => setSeletor({ modo: "adicionar" })}>
                <UserPlus size={18} /> Coroinha
              </button>
              <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={() => salvar(aplicarMudanca(adicionarVagas(missa.id, 1)), "Vaga adicionada")}>
                <Plus size={18} /> Vaga
              </button>
            </div>
          </section>
        </div>
      </div>

      <FolhaFuncao missa={missa} k={funcaoK} onTrocar={setFuncaoK} />

      <SeletorCoroinha
        aberto={!!seletor}
        missa={missa}
        titulo={seletor?.modo === "posicao" ? seletor.titulo : "Adicionar coroinha"}
        onFechar={() => setSeletor(null)}
        onEscolher={escolherPessoa}
      />

      {/* Ações de um coroinha/vaga */}
      <Folha aberta={!!acoes} onFechar={() => setAcoesK(null)} titulo={acoes ? (acoes.vaga ? "Vaga em aberto" : acoes.nome) : ""} subtitulo={acoes?.funcao ? `Função: ${acoes.funcao}` : undefined}>
        {acoes && (
          <div className="grid gap-2 pb-2">
            {!acoes.vaga && (
              <button type="button" className={`${btn.base} ${btn.contorno} justify-start`} onClick={() => (setFuncaoK(acoes.k), setAcoesK(null))}>
                <Sparkles size={18} /> Escolher função
              </button>
            )}
            <button
              type="button"
              className={`${btn.base} ${btn.contorno} justify-start`}
              onClick={() => {
                setSeletor({ modo: "posicao", k: acoes.k, titulo: acoes.vaga ? "Preencher vaga" : `Substituir ${acoes.nome}` });
                setAcoesK(null);
              }}
            >
              <Repeat size={18} /> {acoes.vaga ? "Escolher coroinha" : "Trocar por outro coroinha"}
            </button>
            {!acoes.vaga && (
              <button
                type="button"
                className={`${btn.base} ${btn.contorno} justify-start`}
                onClick={() => {
                  salvar(aplicarMudanca(liberarPosicao(missa.id, acoes.k)), "Vaga aberta");
                  setAcoesK(null);
                }}
              >
                <UserMinus size={18} /> Deixar vaga em aberto
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={() => void aplicarMudanca(moverPosicao(missa.id, acoes.k, -1)).catch((e: Error) => avisar(e.message, "erro"))}>
                <ArrowUp size={18} /> Subir
              </button>
              <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={() => void aplicarMudanca(moverPosicao(missa.id, acoes.k, 1)).catch((e: Error) => avisar(e.message, "erro"))}>
                <ArrowDown size={18} /> Descer
              </button>
            </div>
            <button type="button" className={`${btn.base} ${btn.perigoContorno} justify-start`} onClick={() => void remover(acoes)}>
              <Trash2 size={18} /> {acoes.vaga ? "Remover vaga" : "Remover da missa"}
            </button>
          </div>
        )}
      </Folha>

      {/* Menu da missa */}
      <Folha aberta={menu} onFechar={() => setMenu(false)} titulo="Opções da missa">
        <div className="grid gap-2 pb-2">
          <button type="button" className={`${btn.base} ${btn.contorno} justify-start`} onClick={() => (setMenu(false), setEditando(true))}>
            <Pencil size={18} /> Editar dia, horário, local e celebrante
          </button>
          <button type="button" className={`${btn.base} ${btn.contorno} justify-start`} onClick={duplicar}>
            <Copy size={18} /> Duplicar missa (mesmas vagas)
          </button>
          <button type="button" className={`${btn.base} ${btn.perigoContorno} justify-start`} onClick={() => void apagarMissa()}>
            <Trash2 size={18} /> Excluir missa
          </button>
        </div>
      </Folha>

      <FormMissa
        aberto={editando}
        missa={missa}
        onFechar={() => setEditando(false)}
        onSalvar={(dados) => {
          setEditando(false);
          salvar(aplicarMudanca(editarMissa(missa.id, dados)), "Missa atualizada");
        }}
      />
    </div>
  );
};

export default DetalheMissa;
