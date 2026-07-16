Simulador Didático NR-12 — Transportador de Correia (v1)

Resumo
- Simulador didático single-page que demonstra requisitos selecionados da NR-12 para transportadores: intertravamento de proteção móvel e dispositivos de parada de emergência (cabo tracionado).
- Público: avaliador técnico de automação industrial. O simulador prioriza fidelidade normativa sobre estética.

Como usar
- Abrir `web/index.html` em um navegador (localmente). Nenhum servidor é necessário.

Controle e fluxo
- Controles: Ligar/Desligar, Puxar cabo, Desacionar cabo, Romper cabo, Reparar cabo, Rearme, Abrir/Fechar proteção, Burlar proteção.
- O rearme libera a partida, mas não religa o motor: voltar a operar exige um comando `Ligar` explícito.
- Cada ação registra no log o item da NR-12 que a motiva.

Testes
- `npm test` — roda a suíte em `test/` com o runner nativo do Node (sem dependências).
- Os testes amarram o comportamento normativo: cada caso nomeia o item da NR-12 que verifica.

Avisos
- Ferramenta didática e simulada. Não substitui projeto de segurança real, apreciação de riscos nem responsabilidade técnica (ver `.specify/memory/constitution.md`).
- Sem persistência. Sem alegações de conformidade certificada.

Arquivos principais
- `web/index.html` — interface e visualização SVG.
- `web/style.css` — estilo.
- `web/stateMachine.js` — máquina de estados e mapeamento para itens da NR-12. Sem DOM, testável isoladamente.
- `web/app.js` — ligação entre a máquina de estados e o DOM.
- `test/stateMachine.test.js` — suíte de regressão normativa.
- `.specify/memory/constitution.md` — princípios e escopo normativo (canônico).
- `docs/speckit-plan.md` — esboço técnico.

Base normativa
- Conferido contra o texto oficial da NR-12 (redação atualizada até a Portaria MTP nº 4.219/2022), publicado em gov.br.
- O rearme restaura as funções de segurança sem reiniciar a máquina, conforme a definição de "Rearme manual" do Anexo IV (Glossário), somada a 12.5.3.1 e 12.6.8. Ver `docs/speckit-plan.md`.

Próximos passos
- Backlog v2: falha de dispositivo de segurança com redundância de canais (ver constituição).
- Candidato a v2: visibilidade do cabo a partir da posição de desacionamento (12.6.7 / 12.6.7.1).
