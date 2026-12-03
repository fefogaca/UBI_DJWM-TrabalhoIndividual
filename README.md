![Desenvolvimento de Jogos Web e Móveis](images/ubi-banner.png)

# A Fábrica dos Ecos · Desenvolvimento de Jogos Web e Móveis

Projeto prático individual da unidade curricular de Desenvolvimento de Jogos Web e Móveis, da licenciatura em Informática Web, Móvel e na Nuvem da Universidade da Beira Interior, no ano letivo 2026/2027. É um jogo de plataformas 2D para o browser, feito com Three.js e com o motor de física Rapier.

> [!NOTE]
> **Jogar online:** <https://fefogaca.github.io/UBI_DJWM-TrabalhoIndividual/>
<!-- ASSUMPTION: o repositório é privado; o GitHub Pages só fica acessível se o plano da conta o permitir ou se o repositório passar a público. -->

<!-- SCREENSHOT: substituir pela captura do menu principal -->
<!-- <p align="center"><img src="images/screenshots/menu.png" alt="Menu principal" width="720"></p> -->

## Como correr o projeto

> [!NOTE]
> É preciso ter o Node.js instalado (versão 24 ou mais recente). O jogo não depende de serviços externos e o progresso fica guardado no `localStorage` do browser.

```bash
# instalar dependências
npm install

# correr em modo de desenvolvimento (http://localhost:5173)
npm run dev

# gerar a build para a pasta dist/
npm run build
```

## Assets

Todos os elementos do jogo são de autoria própria:

- **Imagens**: pixel art original, a 16 px por metro, gerada pelo script [`tools/generate-assets.mjs`](tools/generate-assets.mjs). O comando `npm run assets` volta a gerar os PNG em `src/assets/sprites/`.
- **Som e música**: sintetizados em tempo real com a Web Audio API ([`src/Scripts/AudioFx.js`](src/Scripts/AudioFx.js)), sem ficheiros de áudio.
- **Texto**: escrito para o jogo. A interface usa as fontes do sistema, sem fontes externas.

As bibliotecas usadas são o Three.js (licença MIT), o Rapier 2D (Apache-2.0) e o Vite (MIT). Os artigos e a documentação consultados estão em [`referencias.txt`](referencias.txt).

## Personagens

O jogo tem três personagens, cada uma com as suas animações ([`src/Animation/clips.js`](src/Animation/clips.js)):

- **Íris**, a jogadora: parada, corrida, salto, queda, empurrar, dano, segurar e interagir.
- **Eco**, a cópia gravada da Íris: repete os movimentos dela com as mesmas animações, em ciano translúcido, e tem um gesto próprio quando fica em cima de uma placa.
- **Guardião**, o inimigo: andar, alerta, investida, atordoado e desligado.

<!-- SCREENSHOT: Íris, Eco e guardião na mesma cena -->
<!-- <p align="center"><img src="images/screenshots/personagens.png" alt="Íris, Eco e guardião" width="720"></p> -->

## Jogabilidade e regras

Íris está sozinha numa fábrica abandonada onde as portas, os elevadores e as bobinas só funcionam com peso em cima das placas. Para estar em dois sítios ao mesmo tempo, usa os terminais de gravação: grava alguns segundos do que faz e um Eco repete esses movimentos ao lado dela.

- Cada fase começa com **5 de energia**. Chão eletrificado ou um encontrão do guardião tiram um ponto e levam a Íris de volta ao último ponto de controlo. Com zero, perde.
- Um **Eco** grava até 8 segundos. Atravessa tudo, mas conta como peso nas placas e o guardião vê-o. Gravar outro apaga o anterior.
- As **placas** ligam os fios que saem delas. Há portas que abrem com a placa premida e outras que só abrem com ela vazia.
- O **guardião** patrulha, dá o alerta quando vê alguém e investe. Se investir através de uma bobina ligada, desliga-se.
- A fase termina quando a Íris entra na porta de saída aberta.

| Ação | Teclado | Comando (Xbox / PlayStation) | Ecrã tátil |
| --- | --- | --- | --- |
| Andar | `A` `D` ou `←` `→` | Analógico esquerdo ou cruzeta | Cruzeta à esquerda |
| Saltar | `Espaço`, `W` ou `↑` | A / cruz | Botão grande à direita |
| Interagir (gravar Eco, agarrar ou largar caixa) | `E` | X / quadrado | Botão da mão |
| Pausa | `Esc` ou `P` | Menu / Options | Botão no canto superior direito |
| Recomeçar a fase | `R` | No menu de pausa | No menu de pausa |

Nos menus, o comando usa a cruzeta para escolher, A / cruz para confirmar e B / círculo para voltar. As dicas no ecrã mostram sempre a tecla ou o botão do aparelho que se está a usar, e o comando vibra quando a Íris leva dano. Durante as fases há placas de aviso com dicas e o objetivo atual está sempre no HUD.

## Menus e HUD

O menu principal dá acesso à seleção de fases, às instruções e aos créditos. Os créditos indicam o aluno, o ano curricular, o curso, a unidade curricular e o docente responsável. Há ainda o menu de pausa, o ecrã de fase concluída, o ecrã de vitória final e o ecrã de derrota. O volume e o silêncio podem ser mudados no menu principal e na pausa.

O HUD mostra a energia, a fase, o objetivo do momento, o estado do Eco (a gravar, a reproduzir ou a segurar uma placa) e a tecla de interação quando a Íris está ao pé de alguma coisa.

<!-- SCREENSHOT: HUD em jogo e menu de pausa -->
<!--
| HUD | Pausa |
| --- | --- |
| <img src="images/screenshots/hud.png" width="380"> | <img src="images/screenshots/pausa.png" width="380"> |
-->

## Objetivos e níveis

O enunciado pede dois níveis; o jogo tem cinco, por ordem de dificuldade. A primeira fase serve de tutorial e as seguintes juntam as mecânicas em puzzles cada vez mais apertados. Cada fase leva pelo menos um minuto a jogar pelo percurso normal.

| # | Fase | O que pede ao jogador | Tempo de referência |
| --- | --- | --- | --- |
| 1 | **Oficina de Carga** | Tutorial: andar, saltar, empurrar e puxar caixas, usar placas e elevadores, evitar o chão eletrificado | ~70 s |
| 2 | **Linha de Montagem** | Gravar Ecos que seguram placas, acertar o momento certo e combinar Eco com caixa | ~62 s |
| 3 | **Armazém de Peças** | Empilhar duas caixas, livrar-se de um Eco antigo que bloqueia uma porta e passar uma eclusa de portas opostas | ~65 s |
| 4 | **Torre de Comando** | Passar o guardião sem ser visto e fazê-lo investir através da bobina | ~63 s |
| 5 | **Núcleo** | Abrir uma fechadura de três placas com uma só caixa e usar o Eco como isco para o guardião | ~63 s |

<!-- SCREENSHOT: uma captura por fase -->
<!--
| Oficina de Carga | Linha de Montagem | Armazém de Peças |
| --- | --- | --- |
| <img src="images/screenshots/fase1.png" width="260"> | <img src="images/screenshots/fase2.png" width="260"> | <img src="images/screenshots/fase3.png" width="260"> |
| **Torre de Comando** | **Núcleo** | |
| <img src="images/screenshots/fase4.png" width="260"> | <img src="images/screenshots/fase5.png" width="260"> | |
-->

## Código

O código segue as pastas usadas nas fichas práticas:

```
.
├── index.html                 # ecrãs e HUD
├── src/
│   ├── main.js                # arranque: física, texturas, renderizador e jogo
│   ├── style.css              # estilo dos menus e do HUD
│   ├── Scenes/                # Game (menus e progresso), LevelScene (vista) e LevelSimulation (regras)
│   ├── Scripts/               # física, entrada, som, HUD, carregador de mapas e gravação do Eco
│   ├── Prefabs/               # Íris, Eco, guardião, caixas, placas, portas, elevadores, bobinas...
│   ├── Animation/             # folhas de sprites e animadores
│   ├── Levels/                # as cinco fases
│   └── assets/sprites/        # imagens geradas
├── tests/                     # testes automáticos (física e percurso completo de cada fase)
├── tools/                     # gerador da pixel art
├── public/                    # favicon
├── Relatório/                 # relatório em LaTeX
├── images/                    # banner da UBI e capturas de ecrã
└── referencias.txt            # fontes consultadas
```

As fases estão escritas como mapas de carateres em [`src/Levels/`](src/Levels/), onde `#` é parede, `^` é perigo, as letras minúsculas são placas e os dígitos são dispositivos. A física corre num passo fixo de 60 Hz, separado da taxa de fotogramas, para que os Ecos repitam os movimentos sempre da mesma forma. O comando `npm test` joga as cinco fases do início ao fim com um bot e confirma que cada uma chega à saída.

## Publicação

A build (`npm run build`) gera a pasta `dist/`, que é publicada no GitHub Pages. O desenvolvimento é feito no ramo `dev` e as versões entram em `main`. Cada push para `main` corre os testes, faz a build e publica a `dist/` de forma automática ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)).

## Autor

[Felipe Dourado](https://github.com/fefogaca) (53394)

UBI, Universidade da Beira Interior, 2026/2027 · Docente: Prof. Nuno Filipe Alexandre Carapito
