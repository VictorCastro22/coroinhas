import { useMemo, useState } from "react";
import { useEscalaMensal } from "../../dados/useEscalaMensal";
import { useAgora } from "../../utils/datas";
import { comunidadesDe } from "../../utils/comunidades";
import { useParametroPersistente } from "../../utils/useParametroPersistente";
import FiltroComunidade from "../../components/FiltroComunidade";
import ListaCelebracoes from "../../components/ListaCelebracoes";
import Esqueleto from "../../components/Esqueleto";

/** Visão dos FIÉIS: data, horário, local (mapa) e padre — sem a lista de coroinhas. */
const CalendarioMissas: React.FC = () => {
  const { status, missas } = useEscalaMensal();
  const agora = useAgora();
  const [local, setLocal] = useParametroPersistente("local", "filtro-local-missas");
  const [padre, setPadre] = useState("");

  const comunidades = useMemo(() => comunidadesDe(missas), [missas]);
  const padres = useMemo(() => {
    const mapa = new Map<string, string>();
    missas.forEach((m) => m.padres.forEach((p) => mapa.set(p.chave, p.nome)));
    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [missas]);

  // Valor salvo de um mês anterior que não existe mais na escala atual = "Todas".
  const localAtivo = local && comunidades.some((c) => c.chave === local) ? local : null;

  const filtradas = useMemo(
    () =>
      missas.filter(
        (m) => (!localAtivo || m.local.chave === localAtivo) && (!padre || m.padres.some((p) => p.chave === padre)),
      ),
    [missas, localAtivo, padre],
  );

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8">
      <h1 className="mb-4 mt-6 text-center font-playfair text-[28px] font-semibold text-[#535043]">Horários de Missas</h1>

      {status === "carregando" ? (
        <Esqueleto />
      ) : (
        <>
          <FiltroComunidade opcoes={comunidades} valor={localAtivo} onChange={setLocal} />

          {padres.length > 1 && (
            <label className="mb-4 block">
              <span className="sr-only">Filtrar por padre</span>
              <select
                className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm sm:w-auto"
                value={padre}
                onChange={(e) => setPadre(e.target.value)}
              >
                <option value="">Todos os padres</option>
                {padres.map(([chave, nome]) => (
                  <option key={chave} value={chave}>
                    {nome}
                  </option>
                ))}
              </select>
            </label>
          )}

          <ListaCelebracoes
            itens={filtradas}
            agora={agora}
            vazio={
              missas.length === 0
                ? "Os horários deste mês ainda não foram publicados."
                : "Nenhuma missa encontrada com esses filtros."
            }
          />
        </>
      )}
    </div>
  );
};

export default CalendarioMissas;
