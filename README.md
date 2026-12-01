# Paróquia Nossa Senhora da Penha — Maranguape

Site/app (PWA) com horários de **missas**, **confissões** e a **escala dos coroinhas**.
React 18 + TypeScript + Vite 7 + Tailwind 3 + Firebase (Firestore + Auth), hospedado na Vercel.

```bash
npm install
npm run dev       # desenvolvimento
npm run build     # tsc -b + build de produção (gera manifest e service worker)
npm run preview   # testa o build (inclusive offline e instalação)
npm run lint
npm run icones    # regenera public/icons/* a partir de public/logo.png
```

## Fluxo mensal

1. **Coordenação** recebe os PDFs da escala (dias, horários, comunidades, celebrantes e coroinhas — sem funções,
   com vagas “A definir (N)”).
2. Entra em **/painel-coordenacao → Importar**, envia o PDF *por dia* (e, se tiver, o *por coroinha*), confere a
   prévia e publica.
3. **Kauan e os mestres** abrem o painel no celular e atribuem as funções (Turíbulo, Naveta, Cruz e sineta…),
   preenchem as vagas “A definir”, criam missas que vieram em branco e ajustam o que for preciso.
4. Coroinhas e fiéis veem tudo em tempo real em **/escala-fixa** e **/calendario-missas**.

### Importador (aba Importar)

- **PDF** (recomendado): lido no próprio navegador com as posições do texto (pdf.js), então funciona mesmo
  quando o PDF foi editado e o texto aparece fora de ordem no arquivo. Detecta sozinho o modelo
  *organização por dia* ou *por coroinha*.
- **Os dois PDFs juntos**: o *por dia* é a base (traz as vagas); o *por coroinha* completa o que o outro perdeu
  na quebra de página, corrige nomes truncados e retira escalas que não constam na lista completa da pessoa.
  Tudo aparece em “Cruzamento dos PDFs”.
- **Texto colado** (copiado do PDF/WhatsApp) e **JSON** no formato antigo do site também são aceitos.
- Faz automaticamente: locais abreviados → nome oficial (`src/dados/cadastros.ts`), `Pe.`/`Fr.`/`Diác.` →
  Padre/Frei/Diácono, `A definir (N)` → N vagas, observações litúrgicas (Natal, Primeira Eucaristia…),
  notas internas (exceções de limite de missas — só a coordenação vê), virada de ano (`01/01` numa escala de
  dezembro vira o ano seguinte). Todos entram **sem função**.
- **Mesclar** (padrão) preserva as funções já atribuídas e quem os mestres puseram nas vagas; **Substituir**
  apaga o período importado. Antes de publicar, uma cópia vai para `escalas_backups`.

### Nomes e privacidade

[`src/dados/coroinhas.ts`](src/dados/coroinhas.ts) é a fonte de verdade. O nome completo do PDF é cruzado com o
cadastro (sem acentos/preposições, tolerando erro de 1–2 letras, desempate por posição — “Gabriel Cristian Gomes
da Silva” → *Gabriel Cristian*). Reconhecido, grava-se **só o id + nome curto**; o nome completo não vai para o
banco público. Fora do cadastro, ambíguo ou homônimo (dois nomes completos diferentes no mesmo registro): fica o
nome completo — e a prévia permite escolher o vínculo à mão ou ignorar um “nome” que é erro de leitura.
Para variações recorrentes, use `APELIDOS_COROINHAS` em [`src/dados/cadastros.ts`](src/dados/cadastros.ts).

## Dados no Firestore

```
escalas_mensais/mes_atual
  missas         (lista)  → missas + coroinhas_escalados (também lê o texto JSON antigo)
  confissoes     (texto/lista, opcional) → se faltar, usa src/dados/confissoesPadrao.ts
  atualizado_em, atualizado_por
escalas_backups/{auto}   → cópias automáticas antes de cada importação
mestres/{uid}            → quem pode editar (campo opcional "nome")
```

Cada missa:

```json
{
  "id": "2026-12-24-1900-matriz",
  "data": "2026-12-24", "horario": "19h", "local": "Matriz",
  "padre": "Padre Rafael e Diácono Adriano",
  "observacao": "Natal", "nota": "",
  "coroinhas_escalados": [
    { "k": "a1b2c3", "id": "23", "nome": "Clara Albuquerque", "funcao": "Turíbulo" },
    { "k": "d4e5f6", "nome": "Fulana de Tal (fora do cadastro)", "funcao": "" },
    { "k": "g7h8i9", "vaga": true, "nome": "", "funcao": "" }
  ]
}
```

Toda edição do painel é uma **transação** sobre esse documento: duas pessoas editando ao mesmo tempo não se
sobrescrevem. A tela atualiza na hora (otimista) e volta atrás com aviso se a gravação falhar (ex.: sem internet).

## Configuração no Firebase Console (uma vez)

1. **Authentication → Sign-in method** → ative **E-mail/senha**.
2. **Authentication → Users → Adicionar usuário** para cada mestre. Quem não tem e-mail pode usar um
   “usuário”: cadastre `kauan@coroinhas.penha` e ele entra digitando só `kauan`.
3. **Firestore → Dados** → crie a coleção **`mestres`** com um documento por pessoa, cujo **ID é o UID** do
   usuário (copie da lista de Users) e campo `nome` (string, ex.: `Kauan`). Sem esse documento a pessoa entra,
   mas não edita (o painel mostra o UID para facilitar).
4. **Firestore → Regras** → cole o conteúdo de [`firestore.rules`](firestore.rules) e publique.

Para tirar o acesso de alguém: apague o documento em `mestres` (e, se quiser, desative o usuário).
A configuração web do Firebase não é segredo; pode ser trocada por variáveis `VITE_FIREBASE_*` (veja `.env.example`).

## App instalável (PWA) e offline

- `vite-plugin-pwa` gera `manifest.webmanifest` e `sw.js` no build.
- Ícones em `public/icons/` (gerados de `public/logo.png` com `npm run icones`).
- Offline: o app público fica no pré-cache; fotos são guardadas após a 1ª visualização; a escala fica no cache
  persistente do Firestore. O painel e o leitor de PDF não entram no pré-cache (só quem usa baixa) e ficam
  guardados após o 1º uso. Sem internet o painel abre em modo leitura (gravações exigem conexão).
