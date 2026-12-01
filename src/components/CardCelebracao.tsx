import { getMonth } from "date-fns";
import { MapPin, Share2 } from "lucide-react";
import type { Celebracao } from "../types/escala";
import { hojeISO, rotuloDia, situacaoDe } from "../utils/datas";
import { compartilhar, nomesPadres, textoCelebracao } from "../utils/compartilhar";
import { FOTO_PADRAO, rotuloFuncao } from "../dados/cadastros";
import Selo from "./Selo";

interface CardCelebracaoProps {
  c: Celebracao;
  agora: Date;
  proximaId?: string;
  /** Visão dos coroinhas: mostra a lista de coroinhas escalados e funções. */
  mostrarCoroinhas?: boolean;
  /** Chave do coroinha a destacar na lista. */
  destacarCoroinha?: string | null;
}

function aoFalharFoto(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (!img.src.endsWith(FOTO_PADRAO)) img.src = FOTO_PADRAO;
}

const CHAPEU = "/chapeu-natal.png";

const CardCelebracao: React.FC<CardCelebracaoProps> = ({ c, agora, proximaId, mostrarCoroinhas = false, destacarCoroinha }) => {
  const situacao = situacaoDe(c, agora);
  const ehHoje = c.data === hojeISO(agora);
  const ehProxima = c.id === proximaId;
  const natal = getMonth(agora) === 11;

  const borda = situacao === "agora" ? "border-l-green-500" : ehProxima ? "border-l-[#D4AF37]" : ehHoje ? "border-l-amber-200" : "border-l-transparent";

  return (
    <article
      className={`rounded-xl border border-gray-200 border-l-4 ${borda} bg-white p-3 shadow-sm sm:p-4 ${
        situacao === "encerrada" ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Padre(s) */}
        <div className="flex w-16 shrink-0 flex-col items-center">
          <div className="relative flex -space-x-4">
            {c.padres.slice(0, 2).map((p) => (
              <div key={p.chave} className="relative">
                <img
                  src={p.foto}
                  alt={p.nome}
                  loading="lazy"
                  onError={aoFalharFoto}
                  className="h-14 w-14 rounded-full border-2 border-white bg-gray-200 object-cover"
                />
                {natal && (
                  <img src={CHAPEU} alt="" aria-hidden className="pointer-events-none absolute -left-2 -top-3 h-8 w-8 -rotate-[15deg]" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Informações */}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap gap-1">
            {situacao === "agora" && <Selo cor="verde">Acontecendo agora</Selo>}
            {ehProxima && situacao !== "agora" && <Selo cor="dourado">Próxima</Selo>}
            {ehHoje && situacao === "futura" && !ehProxima && <Selo cor="claro">Hoje</Selo>}
            {situacao === "encerrada" && ehHoje && <Selo cor="cinza">Encerrada</Selo>}
          </div>

          <p className="text-lg font-bold leading-tight text-[#535043]">
            {c.horaLabel} <span className="text-sm font-medium text-gray-500">· {rotuloDia(c.data, agora)}</span>
          </p>

          <a
            href={c.local.mapa}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex min-h-[32px] items-center gap-1 font-semibold text-gray-800 underline-offset-2 hover:underline"
            title="Ver no mapa"
          >
            <MapPin size={16} className="shrink-0 text-red-500" aria-hidden />
            <span className="break-words">{c.local.nome}</span>
          </a>

          <p className="text-sm text-gray-600">{nomesPadres(c)}</p>
          {c.observacao && <p className="mt-0.5 text-sm font-medium italic text-[#8a6d14]">{c.observacao}</p>}
        </div>

        <button
          type="button"
          onClick={() => compartilhar(textoCelebracao(c))}
          className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#535043] hover:bg-gray-100 active:scale-95"
          aria-label={`Compartilhar ${c.tipo === "missa" ? "missa" : "confissão"} de ${c.horaLabel} em ${c.local.nome}`}
        >
          <Share2 size={20} />
        </button>
      </div>

      {mostrarCoroinhas && (
        <ul className="mt-3 divide-y divide-gray-100 border-t border-gray-100">
          {c.coroinhas.length === 0 && <li className="py-2 text-sm italic text-gray-400">Nenhum coroinha escalado.</li>}
          {c.coroinhas.map((e, i) => {
            const destaque = !e.vaga && destacarCoroinha === e.chave;
            return (
              <li
                key={`${e.k}-${i}`}
                className={`flex items-center gap-3 py-2 ${destaque ? "-mx-2 rounded-lg bg-amber-50 px-2" : ""}`}
              >
                <div className="relative shrink-0">
                  {e.vaga ? (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed border-gray-300 text-lg font-bold text-gray-300" aria-hidden>
                      ?
                    </span>
                  ) : (
                    <img
                      src={e.foto}
                      alt={e.nome}
                      loading="lazy"
                      onError={aoFalharFoto}
                      className="h-11 w-11 rounded-full bg-gray-200 object-cover"
                    />
                  )}
                  {natal && !e.vaga && (
                    <img src={CHAPEU} alt="" aria-hidden className="pointer-events-none absolute -left-2 -top-3 h-7 w-7 -rotate-[15deg]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className={`truncate text-sm ${destaque ? "font-bold" : "font-medium"} ${e.vaga ? "italic text-gray-400" : "text-gray-800"}`}>
                    {e.vaga ? "A definir" : e.nome}
                  </p>
                  {(!e.vaga || e.funcao) && <p className="text-xs text-gray-500">{rotuloFuncao(e.funcao)}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
};

export default CardCelebracao;
