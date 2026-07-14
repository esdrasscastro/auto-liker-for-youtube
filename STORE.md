# Guia de publicação nas lojas

## Pacotes gerados
`npm install && npm run package` gera em `dist-zips/`:
- `auto-like-youtube-chrome-vX.Y.Z.zip` → Chrome Web Store e Microsoft Edge Add-ons
- `auto-like-youtube-firefox-vX.Y.Z.zip` → Firefox Add-ons (AMO)

A diferença: o pacote do Chrome/Edge remove `browser_specific_settings`; o do
Firefox mantém o bloco `gecko` (id + versão mínima).

## Texto de listagem (pt-BR)

**Nome:** Auto Like para YouTube

**Descrição curta (≤132 caracteres):**
Dá like automático nos vídeos e Shorts do YouTube após um tempo ou % que você define, com lista de canais ignorados.

**Descrição longa:**
Curta automaticamente os vídeos que você assiste no YouTube. Você define quando o
like acontece — após X segundos, uma porcentagem do vídeo, ou um ponto aleatório
para Shorts — e escolhe entre curtir em todos os canais ou só nos que você é
inscrito. Mantenha uma lista de canais ignorados, evite Shorts/lives, humanize o
tempo e acompanhe um histórico local dos likes. Tudo funciona localmente: nenhum
dado é enviado para fora do seu navegador.

Recursos:
• Gatilho por segundos ou percentual (vídeos) e por % com variação (Shorts)
• Modos: todos os canais ou apenas canais inscritos
• Lista de canais sem auto-like (adicione o canal atual com um clique)
• Ignorar Shorts e transmissões ao vivo
• Nunca remove um like já dado
• Histórico local com link para cada vídeo
• Exportar/importar configurações

## Justificativa de permissões (para o formulário da loja)
- **storage:** salvar as preferências e o histórico local do usuário.
- **activeTab:** ler apenas o canal da aba ativa quando o usuário clica em
  "Adicionar canal do vídeo atual". Sem acesso persistente às abas.
- **host youtube.com:** a funcionalidade só faz sentido em páginas do YouTube.
- **Sem código remoto, sem coleta de dados.**

## Checklist Chrome Web Store
- [ ] Conta de desenvolvedor (taxa única de US$5).
- [ ] Upload do zip do Chrome.
- [ ] Ícone 128×128 (incluso) + tile/marquee opcionais.
- [ ] 1–5 screenshots 1280×800 ou 640×400.
- [ ] Descrição curta e longa (acima).
- [ ] URL da Política de Privacidade (publique o PRIVACY.md, ex.: numa página/GitHub).
- [ ] Seção "Práticas de privacidade": marcar que não coleta dados; justificar permissões.
- [ ] Categoria (ex.: Produtividade) e idioma.

## Checklist Microsoft Edge Add-ons
- [ ] Conta de desenvolvedor (gratuita).
- [ ] Mesmo zip do Chrome.
- [ ] Descrição, screenshots e política de privacidade.

## Checklist Firefox (AMO)
- [ ] Conta em addons.mozilla.org (gratuita).
- [ ] Upload do zip do Firefox (a Mozilla assina o pacote).
- [ ] `browser_specific_settings.gecko.id` definido (já incluso).
- [ ] Descrição, screenshots e política de privacidade.
- [ ] Possível revisão do código-fonte (o código não é minificado além do CSS).

## Observações importantes
- **Marca:** não use o logo do YouTube nem "YouTube" de forma que sugira parceria
  oficial. "para YouTube" costuma ser aceito, mas revise as políticas de marca
  de cada loja; um nome mais neutro reduz risco de rejeição.
- **Política de automação:** extensões que automatizam ações (like) são permitidas,
  mas descreva o comportamento com clareza para a revisão.
- **Versão:** faça bump em `manifest.json` a cada envio.

## Atualização v1.5 — marca e uso legítimo

**Nomes localizados (via _locales):**
- EN: Auto Liker for YouTube
- PT: Auto Curtir para o YouTube
- ES: Auto Like para YouTube

**Na página da loja, exiba o nome com ™ e adicione a atribuição na descrição:**

> Auto Liker **for YouTube™**
>
> YouTube™ is a trademark of Google LLC. This extension is an independent tool and
> is not affiliated with, sponsored, or endorsed by Google or YouTube.

**Posicionamento (uso legítimo, ajuda na revisão):**
A extensão é uma ajuda de memória para dar like em criadores que você realmente
assiste — não uma ferramenta de likes falsos. Reforce isso na descrição:

> Never forget to like the creators you actually watch. Auto Liker only counts your
> watch time while the YouTube tab is focused and in the foreground, so it can't be
> used to farm likes across background tabs.

**Recurso anti-abuso:** a opção "Only like when the tab is focused" vem ligada por
padrão — o tempo só conta com a aba ativa e a janela em foco, impedindo uso em
abas de segundo plano.
