Esboço técnico — Simulador NR-12 (v1)

Objetivo
- Simulador didático single-page que demonstra intertravamento de proteções e parada de emergência (cabo tracionado) conforme NR-12.

Arquitetura mínima
- Frontend estático: `web/index.html`, `web/style.css`, `web/stateMachine.js`, `web/app.js`.
- `web/stateMachine.js` — máquina de estados pura, sem DOM. Estado em memória, sem backend, sem persistência.
- `web/app.js` — apenas a ligação entre a máquina e o DOM (botões, status, log).
- A separação existe para que a lógica normativa seja testável sem navegador.
- UI: área de visualização (SVG) + painel lateral de controles + painel de status e log normativo.

Estados
- `PARADO_SEGURO`, `OPERANDO`, `EMERGENCIA_ACIONADA`, `AGUARDANDO_REARME`, `PROTECAO_ABERTA`, `PROTECAO_BURLADA`.
- O estado exibido é derivado das condições reais por `resolveState()`, na ordem de prevalência: emergência (12.6.3(d)) → burla → proteção → rearme pendente → motor.

Fluxo e mapeamento normativo (implementado)
- Estado inicial: parado, proteção fechada, cabo íntegro.
- Ligar: só parte se proteção fechada (ou burlada), cabo íntegro e sem rearme pendente.
- Acionar cabo: a função prevalece (12.6.3(d,f)), o acionador fica retido (12.6.5), exige desacionamento manual (12.6.5.1) e rearme manual (12.6.8).
- Desacionar cabo: libera o acionador, mas NÃO reativa o motor; requer rearme (12.6.8).
- Romper cabo: falha segura (12.8.7). Reversível por `Reparar cabo` — sem isso a simulação trava em `EMERGENCIA_ACIONADA`.
- Abrir proteção durante operação: causa parada (12.5.6(a), 12.5.7(b)). Fechar não reinicia automaticamente (12.5.7(c)) — requer rearme.
- Rearme: libera a partida, não executa a partida. Religar exige comando `Ligar` explícito, conforme o princípio "usuário é agente de toda transição".
- Burlar proteção: permite operar com zona exposta e cita o Anexo IV (demonstra consequência, não instruções de burla). Remover a burla com proteção aberta e motor girando restabelece o intertravamento e aplica parada.

Controles
- `Ligar` / `Desligar`
- `Puxar cabo` / `Desacionar cabo` / `Romper cabo` / `Reparar cabo`
- `Rearme`
- `Abrir proteção` / `Fechar proteção`
- `Burlar proteção`

Critérios de aceitação v1
- Todos os passos do fluxo narrativo são demonstráveis manualmente pelo usuário.
- Cada ação gera uma entrada no log com referência ao item da NR-12 que a motiva.
- Declaração visível de caráter didático e de não-conformidade certificada.
- Nenhum controle leva a um estado sem saída.

Testes
- `test/stateMachine.test.js`, executável com `npm test` (runner nativo do Node, zero dependências).
- Cada teste nomeia o item da NR-12 que amarra; regressões conhecidas têm teste próprio.

Questão normativa em aberto
- O rearme hoje libera a partida sem executá-la, decisão ancorada no princípio "usuário é agente de toda transição" deste documento — não no texto oficial da NR-12, que precisa ser conferido (constituição, princípio I: nada entra por memória ou inferência). Confirmar em 12.5.3 / 12.6.8 se o rearme restaura a possibilidade de partida ou a executa.

Observações
- v2: redundância e monitoramento de falhas (fora do escopo atual).
