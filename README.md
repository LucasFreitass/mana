<div align="center">

# Maná

**Cinco jogos bíblicos para jogar com a galera, usando um celular só.**

De 3 a 14 pessoas, sem cadastro e sem instalar nada.

### [▶ Jogar agora](https://lucasfreitass.github.io/mana/)

[![Testar e publicar](https://github.com/LucasFreitass/mana/actions/workflows/publicar.yml/badge.svg)](https://github.com/LucasFreitass/mana/actions/workflows/publicar.yml)

<img src="docs/imagens/inicio.jpg" width="16%" alt="Tela inicial com os cinco jogos"> <img src="docs/imagens/infiltrado.jpg" width="16%" alt="Resultado de uma rodada do Infiltrado"> <img src="docs/imagens/escrito.jpg" width="16%" alt="Final verdadeiro de uma história no Tá Escrito?"> <img src="docs/imagens/rodadas.jpg" width="16%" alt="Carta de mímica no Três Rodadas"> <img src="docs/imagens/galera.jpg" width="16%" alt="Título ganho no Quem da Galera?"> <img src="docs/imagens/canaa.jpg" width="16%" alt="Mapa do Rumo a Canaã">

</div>

## Os jogos

| Jogo | Como é |
|---|---|
| **Infiltrado** | Todo mundo recebe a mesma palavra, menos uma pessoa, que recebe uma parecida e não sabe. Com 4 pessoas ou mais entram os poderes de Tomé, Pedro e do Profeta. |
| **Tá Escrito?** | Uma história real e estranha da Bíblia, com o final em branco. A galera inventa finais falsos e tenta achar o verdadeiro. |
| **Três Rodadas** | As mesmas cartas três vezes: descrevendo, com uma palavra só e em mímica. |
| **Quem da Galera?** | “Quem dormiria na pregação e cairia da janela?” O mais apontado ganha o título do personagem. |
| **Rumo a Canaã** | Uma corrida do Egito à terra prometida, com um desafio por parada e pragas para jogar nos outros. |

As respostas mostram o versículo, e as cartas não se repetem até o monte acabar, mesmo de um dia para o outro.

## Níveis

No Infiltrado, no Tá Escrito? e no Três Rodadas, cada pessoa pode escolher fácil, médio, difícil ou misto. O aparelho lembra o nível de cada nome.

| Jogo | Como o nível entra |
|---|---|
| **Infiltrado** | A palavra é a mesma para todos, então vale o nível mais fácil da roda. |
| **Tá Escrito?** | Cada história é para uma pessoa, no nível dela, e a vez vai rodando. |
| **Três Rodadas** | Quem mostra recebe primeiro as cartas do seu nível. |

O Quem da Galera? não tem resposta certa, e o Rumo a Canaã já tem a própria escala de dificuldade.

## Colocar no celular

O jogo vira um ícone, abre em tela cheia e funciona sem internet.

- **iPhone:** abra o link no Safari, toque em Compartilhar e em **Adicionar à Tela de Início**.
- **Android:** abra o link no Chrome, toque no menu ⋮ e em **Adicionar à tela inicial**.

Os nomes dos jogadores e o progresso ficam guardados só no aparelho.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 24.2 ou mais novo. Não há dependências para instalar.

```bash
git clone https://github.com/LucasFreitass/mana.git
cd mana
npm start
```

O comando mostra um endereço para o computador e outro para abrir no celular pelo mesmo Wi-Fi.

## Mudar ou criar conteúdo

Todas as palavras, histórias e perguntas ficam em `js/dados/`, e os arquivos têm comentários explicando o formato.

| Arquivo | Conteúdo |
|---|---|
| `infiltrado.js` | Pares de palavras |
| `escrito.js` | Histórias, finais verdadeiros e falsos |
| `cartas.js` | Cartas do Três Rodadas |
| `galera.js` | Perguntas e títulos |
| `canaa.js` | Perguntas, ditados, pistas, paradas e pragas |
| `onde.js` | Onde cada palavra e carta aparece na Bíblia |
| `versiculos.js` | Texto dos versículos, gerado automaticamente |

Cada par, história e carta tem um nível: `facil`, `medio` ou `dificil`. Coloque os itens novos no fim da lista, porque a memória do que já saiu usa a posição.

Depois de mexer:

1. `npm run versiculos` busca o texto das referências novas (precisa de internet).
2. `npm test` acusa pergunta repetida, item sem nível, resposta sem versículo e frase que não bate com o texto bíblico.

## Como o projeto é organizado

```
index.html          página única do jogo
css/  assets/       visual, fontes, ícones e textura de feltro
js/app.js           tela inicial, turma, times e partida salva
js/ui.js            peças de tela usadas por todos os jogos
js/jogos/           um arquivo por jogo
js/dados/           todo o conteúdo
sw.js               faz o jogo abrir sem internet
ferramentas/        busca o texto dos versículos
testes/             regras dos jogos e conferência do conteúdo
.github/workflows/  testa e publica
```

HTML, CSS e JavaScript puros, sem etapa de build. Cada envio para a `main` roda os testes e, se passarem, atualiza o site.
Se criar um arquivo novo em `js/`, inclua na lista do `sw.js`.

## Créditos

- **Versículos:** Biblica® Open Nova Bíblia Viva™, Copyright © 2007, 2010 Biblica, Inc., [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). O original está disponível de graça em [biblica.com](https://www.biblica.com) e [open.bible](https://open.bible).
- **Algumas frases do “Bíblia ou ditado?”:** Bíblia Livre, Copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles, [CC BY 3.0 BR](https://creativecommons.org/licenses/by/3.0/br/).
- **Ajustes no texto:** reticências e aspas nos trechos cortados; colchetes da Bíblia Livre retirados.
- **Fontes:** [Grandstander](https://github.com/Etcetera-Type-Co/Grandstander) e [Figtree](https://github.com/erikdkennedy/figtree), licença SIL OFL 1.1 (cópias em `assets/fontes/`).
