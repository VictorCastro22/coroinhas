import { useEffect, useMemo, useState } from "react";
import type { Celebracao } from "../../../types/escala";
import { LOCAIS, PADRES } from "../../../dados/cadastros";
import { resolverLocal } from "../../../dados/resolver";
import type { DadosMissa } from "../../../dados/mutacoes";
import { useEscalaMensal } from "../../../dados/useEscalaMensal";
import { btn, campo, Contador, Folha } from "../ui";

interface Props {
  aberto: boolean;
  /** Missa a editar; sem ela, cria uma nova. */
  missa?: Celebracao | null;
  /** Data sugerida ao criar (yyyy-MM-dd). */
  dataInicial?: string;
  onFechar: () => void;
  onSalvar: (dados: DadosMissa, vagas: number) => void;
}

function vazio(data: string): DadosMissa {
  return { data, hora: "19:00", local: "Matriz", padre: "", observacao: "", nota: "" };
}

const SUGESTOES_OBS = ["Natal", "Primeira Eucaristia", "Primeira sexta-feira", "Início dos festejos", "Encerramento da festa", "Crisma"];

/** Criar/editar os dados de uma missa (dia, hora, local, celebrante, observações). */
const FormMissa: React.FC<Props> = ({ aberto, missa, dataInicial, onFechar, onSalvar }) => {
  const { missas } = useEscalaMensal();
  const [d, setD] = useState<DadosMissa>(() => vazio(dataInicial ?? ""));
  const [vagas, setVagas] = useState(3);
  const [tentou, setTentou] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setTentou(false);
    if (missa) {
      setD({
        data: missa.data,
        hora: missa.hora,
        local: missa.local.conhecido ? missa.local.nome : missa.localOriginal,
        padre: missa.padres.map((p) => p.nome).join(" e "),
        observacao: missa.observacao,
        nota: missa.nota,
      });
    } else {
      setD(vazio(dataInicial ?? ""));
      setVagas(3);
    }
  }, [aberto, missa, dataInicial]);

  const locais = useMemo(() => [...new Set([...LOCAIS.map((l) => l.nome), ...missas.map((m) => m.local.nome)])].sort((a, b) => a.localeCompare(b, "pt-BR")), [missas]);
  const padres = useMemo(() => [...new Set([...PADRES.map((p) => p.nome), ...missas.flatMap((m) => m.padres.map((p) => p.nome))])].sort((a, b) => a.localeCompare(b, "pt-BR")), [missas]);

  const duplicada = useMemo(() => {
    if (!d.data || !d.hora || !d.local) return null;
    const chave = resolverLocal(d.local).chave;
    return missas.find((m) => m.id !== missa?.id && m.data === d.data && m.hora === d.hora && m.local.chave === chave) ?? null;
  }, [d, missas, missa]);

  const erros = {
    data: !/^\d{4}-\d{2}-\d{2}$/.test(d.data),
    hora: !/^\d{2}:\d{2}$/.test(d.hora),
    local: !d.local.trim(),
  };
  const valido = !erros.data && !erros.hora && !erros.local;
  const localDesconhecido = !!d.local.trim() && !resolverLocal(d.local).conhecido;

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    setTentou(true);
    if (valido) onSalvar(d, vagas);
  };

  const set = (campoNome: keyof DadosMissa) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD((x) => ({ ...x, [campoNome]: e.target.value }));
  const rotulo = "mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500";

  return (
    <Folha
      aberta={aberto}
      onFechar={onFechar}
      titulo={missa ? "Editar missa" : "Nova missa"}
      subtitulo={missa ? "Os coroinhas e funções não mudam." : "Depois de criar, escolha os coroinhas."}
      rodape={
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" form="form-missa" className={`${btn.base} ${btn.primario}`}>
            {missa ? "Salvar" : "Criar missa"}
          </button>
        </div>
      }
    >
      <form id="form-missa" onSubmit={enviar} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className={rotulo}>Data</span>
            <input type="date" className={`${campo} ${tentou && erros.data ? "border-red-400" : ""}`} value={d.data} onChange={set("data")} required />
          </label>
          <label>
            <span className={rotulo}>Horário</span>
            <input type="time" step={900} className={`${campo} ${tentou && erros.hora ? "border-red-400" : ""}`} value={d.hora} onChange={set("hora")} required />
          </label>
        </div>

        <label className="block">
          <span className={rotulo}>Local / comunidade</span>
          <input list="lista-locais" className={`${campo} ${tentou && erros.local ? "border-red-400" : ""}`} value={d.local} onChange={set("local")} placeholder="Ex.: Matriz" autoComplete="off" required />
          <datalist id="lista-locais">
            {locais.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
          {localDesconhecido && <span className="mt-1 block text-xs text-amber-700">Local fora do cadastro — o mapa será uma busca pelo nome.</span>}
        </label>

        <label className="block">
          <span className={rotulo}>Celebrante</span>
          <input list="lista-padres" className={campo} value={d.padre} onChange={set("padre")} placeholder="Ex.: Padre Rafael (ou “Pe. Rafael e Diác. Adriano”)" autoComplete="off" />
          <datalist id="lista-padres">
            {padres.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </label>

        <label className="block">
          <span className={rotulo}>Observação (aparece no site)</span>
          <input className={campo} value={d.observacao} onChange={set("observacao")} placeholder="Ex.: Natal, Primeira Eucaristia…" />
          <span className="mt-2 flex flex-wrap gap-1.5">
            {SUGESTOES_OBS.map((s) => (
              <button key={s} type="button" onClick={() => setD((x) => ({ ...x, observacao: s }))} className="rounded-full bg-[#F2EDD4] px-3 py-1.5 text-xs font-semibold text-[#535043]">
                {s}
              </button>
            ))}
          </span>
        </label>

        <label className="block">
          <span className={rotulo}>Nota interna (só a coordenação vê)</span>
          <textarea className={`${campo} min-h-[72px] py-2`} value={d.nota} onChange={set("nota")} placeholder="Ex.: exceção autorizada para fulano" />
        </label>

        {!missa && (
          <div className="flex items-center justify-between gap-3">
            <span>
              <span className={rotulo}>Vagas “A definir”</span>
              <span className="text-xs text-gray-500">Pode preencher depois.</span>
            </span>
            <Contador valor={vagas} onChange={setVagas} max={12} />
          </div>
        )}

        {duplicada && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            Já existe uma missa às {duplicada.horaLabel} em {duplicada.local.nome} neste dia. Confira se não está duplicando.
          </p>
        )}
        {tentou && !valido && <p className="text-sm font-medium text-red-600">Preencha data, horário e local.</p>}
      </form>
    </Folha>
  );
};

export default FormMissa;
