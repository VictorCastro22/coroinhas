# Paróquia Nossa Senhora da Penha — Maranguape

Site/app (PWA) com horários de **missas**, **confissões** e a **escala dos coroinhas**.
React 18 + TypeScript + Vite 7 + Tailwind 3 + Firebase (Firestore), hospedado na Vercel.

```bash
npm install
npm run dev       # desenvolvimento
npm run build     # tsc -b + build de produção (gera manifest e service worker)
npm run preview   # testa o build (inclusive offline e instalação)
npm run lint
npm run icones    # regenera public/icons/* a partir de public/logo.png
```

## Atualização mensal (fonte única: Firestore)

Todos os horários vêm de **um único documento** no Firestore:

```
coleção:   escalas_mensais
documento: mes_atual
  missas      (string) → JSON com as missas do mês + coroinhas escalados
  confissoes  (string) → JSON com as confissões do mês (opcional)
```

O site monta, a partir desse mesmo JSON, duas visões:

| Tela | Mostra |
|---|---|
| **Missas** (`/calendario-missas`) — fiéis | data, horário, local (com mapa) e padre — **sem** coroinhas |
| **Escala** (`/escala-fixa`) — coroinhas | as mesmas missas **com** `coroinhas_escalados` e funções, busca por nome, PDF, agenda e compartilhar |

### Formato de cada item

```json
[
  {
    "id": "escalanovembro-ivan-2026-11-22-19hs-matriz-1",
    "data": "2026-11-22",
    "horario": "19hs",
    "local": "Matriz",
    "padre": "Padre Ivan",
    "coroinhas_escalados": [
      { "nome": "Maria Eduarda Cordeiro Nogueira", "funcao": "Missal" },
      { "nome": "Kauan", "funcao": "Turíbulo" }
    ]
  }
]
```

- `id` é opcional (se faltar, o site gera um).
- `data`: `2026-11-22` ou `22/11/2026`.
- `horario`: aceita `19hs`, `19h`, `19:00`, `8h30`, `06:15`.
- `padre`: aceita dois padres (`"Padre Ivan e Padre Rafael"`).
- Comentários `// ---` e vírgula sobrando antes de `]` são tolerados.
- Itens com data/horário inválidos são ignorados (o resto continua funcionando).
- Se `confissoes` não existir ou estiver vazio, o site usa `src/dados/confissoesPadrao.ts`.
- Datas passadas **nunca** aparecem como "Hoje" ou "Próxima".

### Variações do PDF/OCR

Nomes são comparados sem acentos, pontuação, hífens ou espaços duplicados, e com tolerância a 1–2 letras
erradas em palavras longas (ex.: "Cardeiro" ≈ "Cordeiro"). Nomes curtos precisam ser exatos ("Kauan" ≠ "Kauane").

Depois de colar o JSON, abra **Coordenação → Conferência**: lá aparecem os coroinhas, padres e locais que o site
**não** reconheceu. Para corrigir, cadastre a variação em [`src/dados/cadastros.ts`](src/dados/cadastros.ts):

- `PADRES[].apelidos` — ex.: `"Padre Rafhael"` → Padre Rafael
- `LOCAIS[].apelidos` — ex.: `"Divino Espirito Santo"` → Divino (com link do mapa)
- `APELIDOS_COROINHAS` — nome do PDF → id em [`src/dados/coroinhas.ts`](src/dados/coroinhas.ts) (foto)

## App instalável (PWA) e offline

- `vite-plugin-pwa` gera `manifest.webmanifest` e `sw.js` no build.
- Ícones em `public/icons/` (gerados de `public/logo.png` com `npm run icones`).
- Offline: o app (HTML/JS/CSS) fica no pré-cache; fotos são guardadas após a 1ª visualização;
  os horários ficam no cache persistente do Firestore (`firebaseConfig.ts`).
- Botão **Instalar app** na barra superior (Android abre o diálogo nativo; iPhone mostra o passo a passo).

## Segurança — pendente

A senha da coordenação está no código do site (qualquer pessoa pode lê-la) e o acesso é marcado só no
navegador. Como o site **não grava mais nada** no Firestore, as regras podem ser somente leitura:

```
match /escalas_mensais/{doc} { allow read: if true; allow write: if false; }
```

(a atualização mensal continua pelo console do Firebase). Proteção real do painel: Firebase Auth.
