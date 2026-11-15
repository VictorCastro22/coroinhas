import { useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

function lerStorage(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravarStorage(chave: string, valor: string | null) {
  try {
    if (valor) window.localStorage.setItem(chave, valor);
    else window.localStorage.removeItem(chave);
  } catch {
    /* modo privado: ignora */
  }
}

/**
 * Valor guardado na URL (?local=divino) — assim o link compartilhado já abre filtrado —
 * e lembrado no aparelho para a próxima visita.
 */
export function useParametroPersistente(parametro: string, chaveStorage: string): [string | null, (v: string | null) => void] {
  const [params, setParams] = useSearchParams();
  const valor = params.get(parametro);

  const definir = useCallback(
    (novo: string | null) => {
      setParams(
        (atual) => {
          const p = new URLSearchParams(atual);
          if (novo) p.set(parametro, novo);
          else p.delete(parametro);
          return p;
        },
        { replace: true },
      );
      gravarStorage(chaveStorage, novo);
    },
    [parametro, chaveStorage, setParams],
  );

  // Primeira visita sem parâmetro na URL: recupera o último valor usado.
  useEffect(() => {
    if (!valor) {
      const salvo = lerStorage(chaveStorage);
      if (salvo) definir(salvo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [valor, definir];
}
