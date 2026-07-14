# Política de Privacidade — Auto Like para YouTube

**Última atualização:** 2026

## Resumo
A extensão **Auto Like para YouTube** não coleta, transmite nem vende qualquer
dado pessoal. Tudo funciona localmente no seu navegador.

## Que dados são armazenados
A extensão guarda apenas as **suas configurações** e um **histórico local** do que
foi curtido, usando o armazenamento do próprio navegador (`chrome.storage`):

- Preferências: modo, tempo/percentual de gatilho, faixa dos Shorts, filtros,
  lista de canais ignorados, opções de comportamento.
- Histórico (opcional, pode ser desativado): título, canal, URL e data dos vídeos
  em que a extensão deu like.

Esses dados ficam **no seu navegador**. As configurações podem ser sincronizadas
entre os seus dispositivos pelo mecanismo de sincronização da sua conta do
navegador (`storage.sync`), sob controle do próprio navegador — a extensão não
tem servidor nem recebe cópia desses dados.

## O que a extensão NÃO faz
- Não envia dados para nenhum servidor externo.
- Não usa serviços de análise, rastreamento ou publicidade.
- Não lê histórico de navegação, senhas ou dados de outras abas/sites.
- Não executa código remoto.

## Permissões e por quê
- **storage** — salvar suas configurações e o histórico local.
- **activeTab** — ao clicar em "Adicionar canal do vídeo atual", ler o nome/ID do
  canal apenas da aba ativa do YouTube.
- **host (youtube.com)** — rodar o script que detecta o vídeo e o botão de like
  somente em páginas do YouTube.

## Ação executada em seu nome
A extensão clica no botão de "gostei" do YouTube em vídeos/Shorts, conforme as
regras que você configurar. Ela nunca remove um like já existente.

## Contato
Dúvidas ou solicitações: esdras.catro@gmail.com

## Marca
YouTube™ é uma marca da Google LLC. Esta extensão é uma ferramenta independente e
não é afiliada, patrocinada nem endossada pela Google ou pelo YouTube.
