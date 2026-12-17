# Issues — Ferramentas RO LATAM

Quadro público de bugs e sugestões das cinco ferramentas do
[latam-tools.com.br](https://latam-tools.com.br), em
[issues.latam-tools.com.br](https://issues.latam-tools.com.br).

Antes disso cada projeto tinha o seu jeito: dois Google Forms despejando numa
planilha, um quadro de sugestões próprio dentro do RagnaRecap e dois projetos
sem nada além do Discord. Ninguém conseguia ver o andamento de nada.

- **Leitura pública.** Qualquer pessoa vê o quadro, filtra por projeto e vota.
- **Envio público.** Qualquer pessoa reporta em `/novo`; o card cai em *Reportado*.
- **Escrita restrita.** Mover, editar, comentar e arquivar exigem login Google
  com um e-mail só.

## Como funciona

React + Vite + TypeScript, Firebase Hosting e Firestore. Sem framework de CSS e
sem biblioteca de componentes — são cinco colunas, uma barra de filtros e um
formulário.

### Rotas

| Rota | O quê |
|---|---|
| `/` | o quadro; aceita `?projeto=`, `?tipo=` e `?busca=` |
| `/novo` | formulário de envio; aceita `?projeto=` para pré-selecionar |
| `/t/:id` | um card, com os comentários |
| `/entrar` | a porta do admin; não é linkada de lugar nenhum |
| `/gravacoes` | a caixa de entrada das gravações do simulador, e o botão que promove uma para card; sem sessão, é "não encontrado" |
| `/:slug` | atalho: `/visuais` redireciona para `/?projeto=visuais` |

**Não existe espaço de URL de admin.** As rotas são as mesmas para todo mundo, e
é ter ou não sessão que decide o que aparece: com sessão, `/` ganha a gaveta de
arquivados, o arrastar, o seletor de coluna e o painel `?card=`, e `/t/:id` ganha
editar, mover, contato, comentar e apagar anexo. Sem sessão, as mesmas URLs são o
quadro público de sempre.

Os filtros vivem na querystring em vez de virarem rota própria porque eles
compõem (projeto × tipo × busca) e porque `/visuais` na raiz brigaria por
espaço de nome com `/novo`, `/t/:id` e `/gravacoes`.

### Colunas

`reportado` · `backlog` · `em_progresso` · `resolvido` · `nao_sera_feito`, mais
uma gaveta `arquivado` que só o admin vê.

`arquivado` é um **booleano separado**, não um sexto status. Isso é o que torna
possível esconder card arquivado do público: regra de segurança não filtra
coleção — para um `list`, o Firestore analisa a *consulta* e só a autoriza se as
restrições dela provarem que todo documento alcançável passa na regra. Então o
cliente é obrigado a mandar `where("arquivado","==",false)`, e sem isso a
consulta inteira é recusada antes de ler qualquer documento. De quebra,
desarquivar devolve o card para o status real em vez de jogá-lo em *Reportado*.

**Todo documento precisa ter o campo.** Um único card sem `arquivado` faz a
regra dar erro e derruba a consulta do quadro para todo mundo — por isso o seed
valida isso e falha alto.

### Ordem dentro da coluna

Por padrão ninguém escolhe: as colunas abertas ordenam por **votos** (empate
desempatado pelo mais novo) e as de encerramento — *Resolvido*, *Não será feito*
e a gaveta — pela **última mexida**.

Com sessão, dá para arrumar a coluna à mão: arrastar um card **em cima de
outro** o encaixa acima ou abaixo dele, conforme a metade da altura em que se
solta. Soltar no vazio da coluna continua sendo só mudar de coluna.

O que fica gravado é um inteiro `ordem` por card, começando em 0. Duas
consequências que valem saber de cor:

- **A pilha inteira é numerada de uma vez**, num lote só. Prender só o card
  arrastado não funcionaria — ele não tem como ficar entre dois vizinhos que não
  têm número, e voltaria sozinho para outro lugar no primeiro voto que chegasse.
  Em troca, a coluna arrumada para de responder aos votos: quem quiser desfazer
  usa o **Ordem automática** no topo dela, que só aparece quando há o que soltar.
- **Card que chega depois entra no fim**, embaixo do que foi arrumado — é o que
  acontece com um relato novo numa coluna já arrumada, e com quem for movido
  para lá pelo seletor (mudar de coluna apaga a `ordem`, que só quer dizer algo
  dentro da pilha onde foi arrumada).

A conta roda sempre sobre a **pilha completa** da coluna, nunca sobre o que está
na tela: arrastar com um filtro ligado não pode embaralhar o que o filtro está
escondendo. E a ordem é do quadro, não da sessão — o que a triagem arruma é o
que o público vê.

### Votos

Um por navegador, guardado em `localStorage`. Limpar o storage vota de novo, e
tudo bem: é termômetro de prioridade, não eleição. A regra do Firestore só
garante que cada escrita pública mexe em um campo e soma exatamente 1.

### Anexos

Quem reporta pode mandar até 5 arquivos: replay `.rrf` ou print de tela.

Cada anexo é um documento em `issues/{id}/anexos/{anexoId}`, com o conteúdo num
campo `bytes` nativo do Firestore — **não** no Cloud Storage, que exigiria plano
Blaze. É a mesma solução que o simulador já usa para receber `.rrf`.

Daí sai o teto de **900 kB por arquivo**: o limite do Firestore é 1 MiB por
documento, e o resto é folga. Um `.rrf` de verdade fica em 50–100 kB e passa
folgado. Imagem é convertida para WebP no navegador antes de subir
(`src/lib/imagem.ts`), apertando primeiro a qualidade e depois a dimensão até
caber — um PNG de 12 MB sai em ~800 kB no pior caso.

Apagar anexo é a única exceção ao `delete: if false` que vale para todo o resto:
qualquer pessoa anexa arquivo, então precisa existir moderação. Só o admin
apaga, pelo painel do quadro ou pela própria página do card.

Imagem colada num comentário vive na **mesma subcoleção**, com um campo
`comentarioId` a mais — é o que decide se ela é renderizada na lista de anexos
do card ou dentro daquele comentário. Ficar junto evita um `onSnapshot` por
comentário na página e herda de graça a regra de leitura (card arquivado nega os
dois), a redução para WebP e o apagar do admin. O selo de anexos do card não
conta essas: ele fala do que veio no relato.

Escrever `comentarioId` exige admin, ao contrário do anexo comum, que é escrita
pública. Sem essa trava qualquer pessoa faria uma imagem sua aparecer *dentro*
da fala do admin — o anexo do card, no fim da página, não empresta essa
autoridade a ninguém.

### Gravações do "Ajude o simulador"

O simulador tem um diálogo que recebe gravações `.rrf` para conferir as fórmulas
contra o jogo. Elas **não são cards**: caem na coleção `gravacoes`, que é caixa
de entrada e não quadro — `allow read: if isAdmin()`, o arquivo num subdocumento
`gravacoes/{id}/arquivo/rrf`, e nick e contato no próprio documento, já que a
coleção inteira é privada.

Isso não é detalhe. Na origem a coleção do simulador era `allow read: if false`
de propósito, para as gravações não ficarem atrás de uma URL adivinhável, e o
consentimento que a pessoa marca fala em o arquivo virar teste no repositório
aberto — não em ficar publicado num quadro.

**Promover é o que publica, e publicar é criar o card**: `/gravacoes` →
*Promover* escreve uma ficha pública em `backlog` com o `.rrf` anexado, o contato
no subdocumento privado e o mesmo id da gravação, numa escrita atômica só. O card
herda a data do envio, não a de hoje — o crédito é do dia em que a pessoa gravou.

Antes isso era um card nascendo `arquivado`. Dava dois sentidos para o mesmo
booleano — "a triagem despachou" e "ninguém olhou ainda" — e empilhava a caixa de
entrada na gaveta de arquivados, junto de bug arquivado por outro motivo.

Fora `promovida`, os estados são `fila`, `conferida` (já serviu de teste, mas não
vira card) e `descartada`. **Descartar não apaga**: é o arquivar daqui. Apagar
existe, e é só para upload que não devia ter entrado — mesma razão pela qual
anexo tem delete.

`npm run move-recordings` recolhe para a coleção nova qualquer gravação que ainda
apareça como card arquivado — o que acontece enquanto houver simulador antigo em
cache por aí. É idempotente e não toca no que já foi promovido.

O ciclo inteiro vive na skill `triage-rrf-uploads`, no repositório do simulador,
que faz pela linha de comando o que esta rota faz pelo navegador.

### Privacidade

Quem reporta pode deixar **nick** (público, aparece no card — o formulário diz
isso) e **contato** (Discord/e-mail, num subdocumento que só o admin lê).

Os 62 cards migrados das planilhas **não** têm nick público: aquelas pessoas
responderam a um formulário privado e nunca combinaram de aparecer num quadro
aberto. O contato delas foi para o subdocumento privado, então dá para dar
retorno sem publicar nada.

### Aviso no Discord

Card novo e público vira um embed no canal de reports do Discord, com projeto,
tipo, título, um trecho da descrição, o nick (quando tem) e o link do card.

Cada anúncio abre um **tópico**, e o card passa a ser acompanhado: quando um PR
é gravado nele, ou quando o status muda, isso é postado dentro do tópico. É o
que faz um report parar de ser uma mensagem que rolou para cima e virar um lugar
onde dá para ver o que aconteceu com ele. O acompanhamento acaba sozinho quando
o card chega a `resolvido` ou `nao_sera_feito`, e a checagem roda a cada 10 min
— não a cada tique — porque cada uma custa uma leitura por card acompanhado, e
ler demais já estourou a cota do plano gratuito uma vez.

Quem faz isso é `tools/announce-discord.mjs`, rodando na instância Oracle do ragassets como
one-shot do systemd a cada 2 min (`infra/issues-discord.{service,timer}`). O
plano gratuito do Firebase não tem Cloud Functions, então o gatilho tem que vir
de fora; e como o serviço não escuta em porta nenhuma, não há endpoint público
para ninguém abusar.

O código fica em `/opt/issues-discord`, o estado em
`/var/lib/issues-discord/estado.json` (não o apague em deploys) e o token em um
drop-in root-only do systemd. Para configurar ou trocar o token sem passá-lo
pelo chat ou histórico do shell, rode
`/opt/issues-discord/infra/configure-token.sh` em uma sessão SSH interativa.
Na primeira instalação, execute `sudo systemctl start issues-discord.service`
antes de `sudo systemctl enable --now issues-discord.timer`: a primeira
execução marca o último report existente e não anuncia os antigos.

Endereço, usuário e chave do host ficam **fora do repositório**, porque ele é
público: estão na skill `deploy`, em `.claude/skills/deploy/`, que o
`.gitignore` cobre e da qual essa é a única cópia.

**Ele consulta o Firestore sem autenticação, de propósito.** Com a identidade de
um visitante anônimo, as regras o deixam listar só card com `arquivado == false`
e negam `issues/{id}/privado/contato` — ou seja, o anunciador *não consegue* ler
o contato de quem reportou. A privacidade é garantida pelo banco, não pelo
cuidado do script, que é por que aqui não entra `firebase-admin` nem service
account.

O acompanhamento do tópico não mudou isso: `status` e `pr` são campos públicos
do card, e lê-los um documento por vez cabe nas mesmas regras. Trocar a consulta
anônima por credencial de admin para ganhar isso teria sido pagar a garantia
inteira por algo que ela já permitia.

### Quando o próprio Discord é o problema

O deadman avisa por **dois** caminhos: o canal e um tópico do ntfy. A razão está
em 20/10/2026, quando o bot perdeu `Enviar mensagens` no canal: o serviço caiu, o
alerta sobre isso foi postado nesse mesmo canal, levou 403 nas 8.755 tentativas e
foi engolido pelo `catch`. Treze dias de silêncio. Vigia que avisa pelo caminho
que ele vigia não é vigia. O tópico do ntfy vem de um drop-in root-only em
`NTFY_TOPICO`, igual ao token, e **não tem padrão no código**: o repositório é
público e tópico de ntfy é senha de quem publica.

Duas consequências de graça: gravação do "Ajude o simulador" não é card até
alguém promover, então nunca é anunciada na chegada; e o marco d'água em disco
significa que a primeira execução não despeja o histórico no canal. (O card que
sai de uma promoção também não é anunciado — ele nasce com a data do envio, que
é anterior ao marco.)

O texto que sai dali é escrita pública anônima, então vai saneado: sem menção em
massa (`allowed_mentions: {parse: []}`), sem URL na descrição, com markdown
escapado e sem caractere invisível. Se 25 cards chegarem num intervalo de 2 min,
ele para em vez de repassar a enxurrada.

```bash
node tools/announce-discord.mjs --dry-run --desde 2020-01-01T00:00:00Z --max 100
```

Renderiza os cards existentes como embeds sem postar nada — é o teste de olho
antes de qualquer mudança no formato.

### Triagem automática

Card novo também abre uma sessão do Claude Code que vai validar o relato e, se
ele proceder, levá-lo até um PR com CI verde no repositório do projeto.

```bash
npm run triage estado        # o que a automação enxerga agora
npm run triage fila          # o que ela pegaria no próximo tique
npm run triage reconciliar   # PR mesclado -> card resolvido
```

**O quadro é a fila.** Não há banco nem arquivo de pendências à parte: `status`
no Firestore *é* a fila. Pegar um card é movê-lo para `em_progresso`, e a escrita
vai com precondição de `updateTime`, então dois despachantes não conseguem pegar
o mesmo card. A consequência boa é que a fila é a coluna que você já olha: tirar
um card dela é arrastá-lo para outra coluna, e nada aqui precisa saber disso.

**Marca d'água, como no anunciador.** `npm run triage bootstrap` grava "a partir
de agora" e o que já estava em `reportado` fica para trás. Sem isso, ligar a
automação com a fila cheia despejaria uma sessão por card acumulado. Rode uma vez
só, à mão: um turno automático nunca grava a marca.

**Teto de sessões simultâneas** (`TRIAGEM_EM_VOO_MAX`, padrão 5). O limite não é
do Firestore nem do GitHub — é da máquina, que roda os testes, sobe instância e
tira captura de cada sessão. Só conta o que a automação pegou: card que você
moveu à mão para `em_progresso` não ocupa vaga.

**O caminho de volta é o PR.** A sessão registra o PR no card (`npm run triage
pr <id> <dono/repo#N>`), e `reconciliar` pergunta ao `gh` se ele foi mesclado —
só então o card vira `resolvido`, com o link no comentário. Card só fecha com
merge como prova; nenhuma sessão move card para `resolvido` por conta própria.

**O aviso vai para o celular pelo [ntfy.sh](https://ntfy.sh).**

```bash
npm run triage -- avisar <id> --mensagem "PR #77 pronto para revisão. CI verde."
npm run triage -- alarme --mensagem "Despachante parado."   # sem card para apontar
```

O nome do tópico **não está aqui nem no código**: este repositório é público, e
tópico do ntfy é senha de quem publica — quem souber o nome manda notificação
para o celular com `click` para qualquer URL, que é um pescador pronto. Ele mora
em `ntfyTopico`, no mesmo `estado.json` fora do repositório onde a marca d'água
já mora (ou em `TRIAGEM_NTFY_TOPICO`). Sem isso configurado, `avisar` falha
dizendo onde gravar.

O link do aviso não sai do texto, sai do card: **com PR registrado abre o PR, sem
PR abre o card.** Aviso sem PR é card que não virou PR — relato que não procede,
ou sessão travada —, e nesse caso o que se precisa ler é justamente o comentário
que a triagem acabou de deixar ali. `linkDoAviso` tem teste porque errar esse
link é mandar o aviso para lugar nenhum.

O tópico é público por desenho (quem souber o nome, lê), então o aviso carrega só
o título do card, uma frase e o link — nunca contato de quem reportou.

**A sessão continua ouvindo o PR.** Ao abrir o PR ela liga o monitor do app
(`auto_fix`/`address_comments`) e se fila na seção **Auto issues** da barra
lateral; sessão que não gerou PR fica fora da seção. Depois disso ela acorda
quando o CI falha e quando chega comentário — e atende **só o comentário cujo
`author.login` é `adsonpleal`**. Qualquer outro autor, inclusive o
`github-actions` que comenta o link do preview, é informação e não ordem. Pedido
fora do código daquele PR (mesclar, mexer em outro repositório, mover card) não é
atendido nem vindo dele.

| projeto | repositório |
|---|---|
| `simulador` | `adsonpleal/latam-ro-calc` |
| `visuais` | `adsonpleal/latamvisuais` |
| `recap` | `adsonpleal/ragreplaystats` |
| `calc` | `adsonpleal/ragcalc` |
| `mercado` | `adsonpleal/latam-market` |

`tools/triagem.test.mjs` cobra essa tabela contra `src/lib/projetos.ts`: projeto
novo no quadro sem repositório mapeado é `npm test` vermelho, não uma sessão
abrindo PR no lugar errado.

**Este escreve autenticado**, ao contrário do anunciador — mover card e comentar
são escritas que as regras só liberam para o admin. Em compensação ele nunca lê
`privado/contato`: não há caminho de código para isso.

O passo a passo que cada sessão segue está em
`.agents/skills/triagem-automatica/SKILL.md`.

#### The Firestore wakes the automation, not a clock

`tools/listen.mjs` opens a listener on the board and prints one line per new card:

```bash
npm run listen               # keeps listening
npm run listen -- --mark     # prints the stored watermark
```

It used to be a scheduled Claude Code task, every 15 minutes, asking Firestore
whether a new card had arrived: 54 reads per cycle, 5,184 per day, and a whole
model turn per question — almost always to hear "no". The listener flips who
speaks first. The initial snapshot costs one read per card in `reportado` (fewer
than 20 today) and after that it is one read per change.

**Every stdout line becomes a notification** in the session that armed the
listener, and that session is what opens the card's triage session. So a line is
printed only for a genuinely new card, or when the listener dies — every
diagnostic goes to stderr, which notifies nobody. A listener that dies in silence
is indistinguishable from a quiet board, and that is the silence `LISTENER DIED`
exists to prevent.

**It keeps a watermark of its own**, in `listen.json` next to `estado.json` and
not inside it: the two writes would collide, and `estado.json` holds the ntfy
topic. The watermark is compared by the instant's raw fields, never through
`Date`: Firestore stamps microseconds and `Date` truncates to milliseconds, which
would land the watermark *before* the card it came from and make that card news
again on every restart. The announcer documents the same care, for the same
reason.

And a restart is routine, not an exception: whoever arms the listener restarts it
from time to time on purpose, because a stalled resident process stays "alive"
forever with its announcements stopped. The on-disk watermark is what makes the
restart neither lose nor repeat a card.

**This one reads anonymously**, like the announcer and unlike `triage.mjs`: the
rules allow listing `arquivado == false` with `limit <= 500`, so the listener
cannot read `privado/contato` even by accident. An admin credential would
override the rules and throw that guarantee away.

**It also runs `reconciliar` every 15 minutes**, and that is not an extra: it is
the half of the dispatcher a listener cannot replace. A card becomes `resolvido`
when its pull request is merged, and a merge on GitHub pushes nothing here — only
asking finds out. So that half still needs a clock, and this is the resident
process we have. It costs no model turn, because it is a CLI command rather than
a session, and a run reads the same ~20 documents the queue reads.

Everything `reconciliar` writes to stderr is announced **even when it exits 0**,
because that is how it behaves: when `gh` cannot answer for one card it logs the
reason, skips the card and carries on, so the run succeeds with a card left
behind. The `reconciliados: N de M` summary is never announced — it is printed
every run, and a notification every quarter of an hour teaches whoever reads them
to stop reading.

## Desenvolvimento

```bash
npm install
npm run dev
npm test
npm run build
```

Não há projeto de dev separado: `npm run dev` fala com o Firestore de produção.
Escrita pública é só criar card e votar, então o estrago possível é pequeno —
mas evite testar envio com o formulário apontado para valer.

## Deploy

Hosting sai no push para `main` (`.github/workflows/firebase-hosting-merge.yml`).

**Regras e índices do Firestore são deploy manual**, de propósito:

```bash
firebase deploy --only firestore
```

Assim a credencial do CI não precisa de escrita no banco, e uma regressão de
regra não entra de carona num push de rotina.

O anunciador do Discord **não sai neste caminho** — ele mora na instância Oracle
do ragassets e é deploy manual (tar + scp + `infra/apply-unit.sh`). Os comandos
estão em `.agents/skills/deploy/SKILL.md`.

## Migração

`data/seed-issues.json` é a fonte da verdade do que veio do mundo antigo.

O contato de quem reportou **não** fica nesse arquivo, que é público: o import o
grava em `data/seed-contacts.local.json`, ignorado pelo git, e o seed o lê se ele
existir. Sem ele, o seed roda igual e não mexe nos contatos que já estão no
Firestore, nem com `--force`.

```bash
npm run import     # relê as planilhas + o Firestore do recap e regenera o JSON
npm run seed -- --dry-run
npm run seed
npm run move-recordings -- --dry-run   # gravação que virou card arquivado -> coleção `gravacoes`
```

O seed é idempotente: usa id determinístico e cria com `currentDocument.exists=false`,
então rodar de novo pula o que existe em vez de sobrescrever. Sem isso, uma
segunda execução devolveria para *Reportado* um card já movido para *Em progresso*.

As planilhas não tinham campo de título — a tabela `REVISAO` em
`tools/import-spreadsheets.mjs` é a leitura humana de cada linha, feita uma vez
na migração e chaveada pela origem (para reescrever um título não mudar o id do
card).

Credencial: se `GOOGLE_APPLICATION_CREDENTIALS` estiver definida, usa a chave de
service account; senão usa o token que o `firebase login` já deixou na máquina.

## Administração

`/entrar` → entrar com Google. **Qualquer conta Google consegue entrar** e ganha
um registro de usuário; nenhuma delas consegue escrever nada. O portão é a regra
`isAdmin()` em `firestore.rules`, não a interface — o que a interface faz é
mostrar ou esconder controles.

Depois disso não há para onde ir: os poderes aparecem nas próprias URLs
públicas. `/entrar` só é útil de novo para sair, ou quando a marca abaixo some.

### Por que existe uma marca em localStorage

O SDK de auth são ~40 kB gz. Enquanto o admin tinha rota própria, bastava
carregá-la em `lazy()` para o público nunca baixá-lo. Com as ações morando nas
mesmas URLs de todo mundo, algo precisa dizer se vale a pena perguntar se há
sessão — e é `issues.latamtools.admin` (ver `src/lib/auth.ts`).

Sem a marca, `SessaoProvider` resolve "sem sessão" já na primeira render e nunca
toca no import. Ela **não é segurança**: forjá-la só faz baixar o SDK e descobrir
que não há sessão. E perdê-la não tranca ninguém para fora — `/entrar` liga o
observador sem consultá-la, então a sessão que ainda estiver no IndexedDB é
reconhecida sem popup nenhum.

Arrastar card funciona no desktop. No celular, use o seletor de coluna e as
setas ↑↓ que aparecem em cada card — arrastar (HTML5 drag and drop) não funciona
em toque nenhum, nem no Safari do iPhone nem no Chrome do Android. As setas
fazem o mesmo que arrastar em cima do vizinho de cima ou de baixo, e por isso
continuam certas com filtro ligado; de quebra funcionam no teclado e no leitor
de tela.

### Endurecer depois, se precisar

- **UID no lugar do e-mail.** Depois do primeiro login, pegue o UID em
  Authentication → Users e troque a checagem de `isAdmin()`.
- **App Check com reCAPTCHA v3.** Regra de segurança não sabe limitar taxa; hoje
  o envio tem campo-isca, espera de 60 s e limites de tamanho. Se aparecer flood
  de verdade, é aqui que se resolve.
