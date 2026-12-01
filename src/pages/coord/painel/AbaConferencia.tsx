import { useMemo } from "react";
import { CheckCircle2, Download, ExternalLink } from "lucide-react";
import { COLECAO, DOCUMENTO, useEscalaMensal } from "../../../dados/useEscalaMensal";
import { btn } from "../ui";

/** Estado do documento, nomes não reconhecidos e cópia de segurança. */
const AbaConferencia: React.FC = () => {
  const { missas, missasBrutas, confissoes, origem, avisos, confissoesDoFallback, atualizadoEm, atualizadoPor } = useEscalaMensal();

  const naoReconhecidos = useMemo(() => {
    const coroinhas = new Map<string, number>();
    const locais = new Set<string>();
    const padres = new Set<string>();
    for (const c of [...missas, ...confissoes]) {
      if (!c.local.conhecido) locais.add(c.localOriginal || "(vazio)");
      c.padres.filter((p) => p.chave.startsWith("x-")).forEach((p) => padres.add(p.nome));
      c.coroinhas.filter((e) => !e.vaga && !e.cadastrado).forEach((e) => coroinhas.set(e.nome, (coroinhas.get(e.nome) ?? 0) + 1));
    }
    return { coroinhas: [...coroinhas.entries()], locais: [...locais], padres: [...padres] };
  }, [missas, confissoes]);

  const baixarBackup = () => {
    const blob = new Blob([JSON.stringify(missasBrutas, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `escala-backup-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const total = naoReconhecidos.coroinhas.length + naoReconhecidos.locais.length + naoReconhecidos.padres.length;

  return (
    <div className="space-y-3 text-sm">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-bold text-gray-700">
          Documento {COLECAO}/{DOCUMENTO}
        </h2>
        <ul className="space-y-1 text-gray-600">
          <li>
            Missas: <b>{missas.length}</b> · coroinhas escalados: <b>{missas.reduce((n, m) => n + m.coroinhas.filter((c) => !c.vaga).length, 0)}</b> · vagas:{" "}
            <b>{missas.reduce((n, m) => n + m.coroinhas.filter((c) => c.vaga).length, 0)}</b>
          </li>
          <li>
            Confissões: <b>{confissoes.length}</b>
            {confissoesDoFallback && " — campo “confissoes” ausente; usando a lista padrão do site"}
          </li>
          <li>Origem: {origem === "servidor" ? "servidor (atualizado em tempo real)" : "cópia salva no aparelho (sem internet)"}</li>
          {atualizadoEm && (
            <li>
              Última alteração: {atualizadoEm.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
              {atualizadoPor && ` por ${atualizadoPor}`}
            </li>
          )}
        </ul>
        <button type="button" onClick={baixarBackup} className={`${btn.base} ${btn.contorno} mt-3 w-full`}>
          <Download size={18} /> Baixar cópia (JSON)
        </button>
        <p className="mt-2 text-xs text-gray-500">
          Antes de cada importação o site guarda uma cópia em <code>escalas_backups</code> (Firebase Console). O JSON baixado aqui pode ser reimportado na aba Importar.
        </p>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-bold text-gray-700">Nomes fora dos cadastros</h2>
        {total === 0 ? (
          <p className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 size={18} /> Todos os coroinhas, celebrantes e locais estão cadastrados.
          </p>
        ) : (
          <>
            <p className="mb-2 text-xs text-gray-500">Aparecem com foto padrão / mapa por busca. Para cadastrar, edite src/dados/coroinhas.ts (coroinhas) ou src/dados/cadastros.ts (padres e locais).</p>
            {naoReconhecidos.coroinhas.length > 0 && (
              <p className="mb-1">
                <b>Coroinhas:</b> {naoReconhecidos.coroinhas.map(([n, q]) => `${n} (${q})`).join(", ")}
              </p>
            )}
            {naoReconhecidos.padres.length > 0 && (
              <p className="mb-1">
                <b>Celebrantes:</b> {naoReconhecidos.padres.join(", ")}
              </p>
            )}
            {naoReconhecidos.locais.length > 0 && (
              <p>
                <b>Locais:</b> {naoReconhecidos.locais.join(", ")}
              </p>
            )}
          </>
        )}
      </section>

      {avisos.length > 0 && (
        <section className="rounded-2xl bg-amber-50 p-4 shadow-sm">
          <h2 className="mb-2 font-bold text-amber-900">Itens ignorados na leitura</h2>
          <ul className="list-disc space-y-1 pl-5 text-amber-900">
            {avisos.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </section>
      )}

      <a href="/escala-fixa" target="_blank" rel="noopener" className={`${btn.base} ${btn.fantasma} w-full`}>
        <ExternalLink size={16} /> Ver como os coroinhas veem
      </a>
    </div>
  );
};

export default AbaConferencia;
