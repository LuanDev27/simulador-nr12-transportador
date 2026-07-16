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

Questão normativa do rearme — RESOLVIDA
- Pergunta: o rearme restaura a possibilidade de partida ou executa a partida?
- Resolvida contra o texto oficial da NR-12 (redação atualizada até a Portaria MTP nº 4.219/2022, PDF publicado em gov.br), não por inferência.
- Item decisivo, Anexo IV (Glossário): "Rearme manual: Função de segurança utilizada para restaurar manualmente uma ou mais funções de segurança antes de reiniciar uma máquina ou parte dela." O rearme antecede o reinício; reiniciar é ato separado e posterior.
- Corroboram: 12.5.3.1 ("a condição de parada deve ser mantida até que existam condições seguras para o rearme") e 12.6.8 (rearme "somente após a correção do evento que motivou o acionamento").
- Conclusão: a implementação atual está correta. O rearme limpa a pendência; religar exige comando Ligar explícito. Coberto pelos testes que citam Anexo IV, 12.5.3.1 e 12.6.8.

Correções de citação decorrentes da conferência
- A parada por ruptura/afrouxamento do cabo passou a citar 12.6.6(a) ("chaves de parada de emergência que trabalhem tracionadas, de modo a cessarem automaticamente as funções perigosas... em caso de ruptura ou afrouxamento dos cabos"), que é o fundamento da falha segura. Antes citava 12.8.7, que trata de haver dispositivos ao longo da extensão — justifica a existência do cabo, não o comportamento em caso de ruptura.
- 12.8.7 passou a ser citado no acionamento do cabo, onde de fato se aplica.
- Confirmado que o Anexo IV é o Glossário e que "Burla" está definida nele.

Candidato a v2 identificado na conferência (NÃO implementar na v1)
- 12.6.7 / 12.6.7.1: as chaves devem ficar localizadas de modo que todo o cabo seja visível da posição de desacionamento; não sendo possível, exige-se inspeção de toda a extensão do cabo após a atuação e antes do desacionamento. Exige justificativa e aprovação prévia (constituição, princípio III).

Observações
- v2: redundância e monitoramento de falhas (fora do escopo atual).
