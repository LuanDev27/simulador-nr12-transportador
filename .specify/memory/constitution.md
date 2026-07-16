# Constituição — Simulador Didático NR-12 (Transportador de Correia)

Escopo normativo: NR-12 (redação atualizada até Portaria MTP nº 4.219/2022).
Itens relevantes: 12.5 (Sistemas de segurança), 12.6 (Dispositivos de parada de
emergência), 12.8 (Transportadores de materiais).

Público-alvo: avaliador técnico de automação industrial.

## Core Principles

### I. Correção normativa acima de tudo (INEGOCIÁVEL)

Conflitos entre elegância técnica e fidelidade à NR-12 resolvem-se em favor da
norma. Comportamento que não reflete o texto normativo é bug. Toda regra
implementada deve ser rastreável a um item numerado da NR-12. Nenhum requisito
normativo entra por memória ou inferência: só entra o que constar no texto
oficial.

### II. A parada de emergência prevalece sobre todos os comandos

Conforme 12.6.3 (d, f): o E-stop prevalece e deve estar disponível/operacional a
qualquer tempo. Conforme 12.6.3 (b): é medida auxiliar, não substitui medidas de
proteção nem sistemas automáticos. O simulador não deve demonstrar que o E-stop
substitui proteção.

### III. Escopo congelado (v1)

Um transportador contínuo de correia. Cabo de emergência tracionado ao longo da
extensão (12.6.6, 12.8.7). Proteção móvel com dispositivo de intertravamento
(12.5.6 "a", 12.5.7). Rearme manual obrigatório (12.5.3, 12.6.8). Dois desfechos
observáveis: proteção íntegra vs. proteção burlada. Qualquer adição exige
justificativa escrita e aprovação prévia antes de entrar em `/speckit-plan`.

### IV. Nada de infraestrutura prematura

Sem login, banco, backend, multiusuário. Estado em memória.

### V. O simulador ensina, não decora

Cada estado visual tem causa rastreável na lógica e no item normativo. Animação
sem fundamento normativo será removida.

### VI. Honestidade de escopo

Declaração visível de que é didático e simulado; não substitui projeto de
segurança real, apreciação de riscos, nem responsabilidade técnica de
profissional habilitado (12.5.2 "b"). Sem alegações de conformidade certificada.

### VII. Segurança de código

Segredos apenas em `.env`. Sem ações irreversíveis sem confirmação. Validação de
entrada; HTTPS em produção.

## Backlog aprovado (v2 — NÃO IMPLEMENTAR NA v1)

- Falha de dispositivo de segurança (contato colado/soldado) com redundância de
  canais e detecção de discrepância.
- Fundamentos normativos: 12.5.2 "e", 12.4.14, Anexo IV (Categoria 3).
- Justificativa do adiamento: exige redundância e amplia escopo; fica para v2.

## Critério de pronto (aceitação)

Um técnico de automação abre o simulador, entende em 60 segundos o que é
demonstrado e não encontra erro normativo.

## Development Workflow

Notas de implementação (v1):

- Estado em memória: manter um único cenário configurável (transportador + cabo
  + proteção intertravada).
- Eventos observáveis: acionamento de E-stop local, puxador de cabo,
  abertura/burlamento da proteção, rearme manual.
- Cada evento deve registrar qual item da NR-12 o motiva (ex.: "12.6.3(d):
  E-stop prevalece").
- Interface mínima: painel lateral com indicadores de status e um log de
  histórico de eventos e referências normativas.
- Usuário é agente de toda transição: evitar timers e automações que religuem o
  equipamento sem comando explícito.

Disciplina de regressão: o comportamento normativo é coberto por testes em
`test/`, executáveis com `npm test` (runner nativo do Node, sem dependências).
Cada teste nomeia o item da NR-12 que amarra. Alteração de comportamento
normativo sem teste correspondente não entra.

## Governance

Esta constituição prevalece sobre outras práticas do projeto. Emendas exigem
justificativa escrita e aprovação prévia do responsável antes de entrar em
`/speckit-plan`. Toda revisão deve verificar a rastreabilidade das regras aos
itens da NR-12.

**Version**: 1.0.0 | **Ratified**: 2026-07-16 | **Last Amended**: 2026-07-16
