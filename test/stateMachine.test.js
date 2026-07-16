const test = require('node:test');
const assert = require('node:assert/strict');
const { createMachine, STATES, CABLE } = require('../web/stateMachine.js');

// Cada teste amarra um comportamento a um item da NR-12 citado no nome.
// Constituição, princípio 1: comportamento que não reflete a norma é bug.

test('estado inicial: parado, proteção fechada, cabo íntegro', () => {
  const m = createMachine();
  const s = m.getState();
  assert.equal(s.power, false);
  assert.equal(s.protectionClosed, true);
  assert.equal(s.cableState, CABLE.TENSIONED_OK);
  assert.equal(s.systemState, STATES.PARADO_SEGURO);
});

test('liga quando todas as condições de segurança estão satisfeitas', () => {
  const m = createMachine();
  assert.equal(m.requestStart(), true);
  assert.equal(m.getState().systemState, STATES.OPERANDO);
});

test('12.5.7(b): abrir a proteção durante a operação para o motor', () => {
  const m = createMachine();
  m.requestStart();
  m.openProtection();
  const s = m.getState();
  assert.equal(s.power, false);
  assert.equal(s.awaitingRearm, true);
  assert.equal(s.systemState, STATES.PROTECAO_ABERTA);
});

test('12.5.7(c): fechar a proteção não reinicia o motor', () => {
  const m = createMachine();
  m.requestStart();
  m.openProtection();
  m.closeProtection();
  const s = m.getState();
  assert.equal(s.power, false);
  assert.equal(s.systemState, STATES.AGUARDANDO_REARME);
});

// Anexo IV (Glossário) da NR-12 define rearme manual como a função que restaura
// as funções de segurança "antes de reiniciar" a máquina — reiniciar é ato
// separado. Confirmado no texto oficial (redação até Portaria MTP 4.219/2022).
test('Anexo IV + 12.6.8: o rearme restaura a segurança, mas não reinicia a máquina', () => {
  const m = createMachine();
  m.requestStart();
  m.openProtection();
  m.closeProtection();
  m.rearm();
  const s = m.getState();
  assert.equal(s.awaitingRearm, false, 'rearme deve limpar a pendência');
  assert.equal(s.power, false, 'rearme NÃO pode religar o motor sozinho');
  assert.equal(s.systemState, STATES.PARADO_SEGURO);
});

test('após o rearme, um comando Ligar explícito volta a operar', () => {
  const m = createMachine();
  m.requestStart();
  m.openProtection();
  m.closeProtection();
  m.rearm();
  assert.equal(m.requestStart(), true);
  assert.equal(m.getState().power, true);
});

test('12.6.5: cabo puxado para o motor e retém o acionador', () => {
  const m = createMachine();
  m.requestStart();
  m.pullCable();
  const s = m.getState();
  assert.equal(s.power, false);
  assert.equal(s.cableState, CABLE.ACIONADO);
  assert.equal(s.awaitingRearm, true);
  assert.equal(s.systemState, STATES.EMERGENCIA_ACIONADA);
});

test('12.6.5.1: desacionar o cabo não religa o motor', () => {
  const m = createMachine();
  m.requestStart();
  m.pullCable();
  m.releaseCable();
  const s = m.getState();
  assert.equal(s.cableState, CABLE.TENSIONED_OK);
  assert.equal(s.power, false);
  assert.equal(s.awaitingRearm, true, 'ainda exige rearme manual');
  assert.equal(s.systemState, STATES.AGUARDANDO_REARME);
});

test('12.6.6(a): cabo rompido ou afrouxado aplica parada por falha segura', () => {
  const m = createMachine();
  m.requestStart();
  m.breakCable();
  const s = m.getState();
  assert.equal(s.power, false);
  assert.equal(s.cableState, CABLE.ROMPIDO_OU_FROUXO);
  assert.equal(s.systemState, STATES.EMERGENCIA_ACIONADA);
});

test('regressão: cabo rompido é recuperável (não trava a simulação)', () => {
  const m = createMachine();
  m.requestStart();
  m.breakCable();
  assert.equal(m.repairCable(), true);
  assert.equal(m.getState().cableState, CABLE.TENSIONED_OK);
  m.rearm();
  assert.equal(m.requestStart(), true, 'deve voltar a operar após reparo + rearme');
});

test('12.6.3(d): a emergência prevalece sobre o comando Ligar', () => {
  const m = createMachine();
  m.pullCable();
  assert.equal(m.requestStart(), false);
  assert.equal(m.getState().power, false);
});

test('12.6.8: rearme bloqueado enquanto o cabo está acionado', () => {
  const m = createMachine();
  m.requestStart();
  m.pullCable();
  assert.equal(m.rearm(), false);
  assert.equal(m.getState().awaitingRearm, true);
});

test('12.6.8: o rearme só é aceito após a correção do evento que causou a parada', () => {
  const m = createMachine();
  m.requestStart();
  m.breakCable();
  assert.equal(m.rearm(), false, 'cabo ainda rompido: evento não corrigido');
  m.repairCable();
  assert.equal(m.rearm(), true, 'evento corrigido: rearme liberado');
});

test('12.5.3.1: a parada se mantém até haver condições seguras para o rearme', () => {
  const m = createMachine();
  m.requestStart();
  m.pullCable();
  m.rearm();               // tentativa com o cabo ainda acionado
  assert.equal(m.getState().power, false, 'a condição de parada deve ser mantida');
  m.releaseCable();
  assert.equal(m.getState().power, false, 'desacionar não basta');
  m.rearm();
  assert.equal(m.getState().power, false, 'rearme não reinicia');
  assert.equal(m.requestStart(), true, 'só o comando Ligar reinicia');
});

test('rearme bloqueado com a proteção aberta', () => {
  const m = createMachine();
  m.requestStart();
  m.openProtection();
  assert.equal(m.rearm(), false);
});

test('12.5.6(a): sem burla, não liga com a proteção aberta', () => {
  const m = createMachine();
  m.openProtection();
  assert.equal(m.requestStart(), false);
  assert.equal(m.getState().power, false);
});

test('Anexo IV: a burla permite operar com a zona exposta (demonstra o risco)', () => {
  const m = createMachine();
  m.toggleBypass();
  m.openProtection();
  assert.equal(m.requestStart(), true);
  const s = m.getState();
  assert.equal(s.power, true);
  assert.equal(s.bypassed, true);
});

test('regressão: remover a burla com proteção aberta e motor girando aplica parada', () => {
  const m = createMachine();
  m.toggleBypass();
  m.openProtection();
  m.requestStart();
  m.toggleBypass(); // remove a burla
  const s = m.getState();
  assert.equal(s.power, false, 'o intertravamento volta a valer');
  assert.equal(s.awaitingRearm, true);
  assert.equal(s.systemState, STATES.PROTECAO_ABERTA, 'nunca PARADO_SEGURO com a proteção aberta');
});

test('12.6.3(d): a emergência prevalece sobre a burla', () => {
  const m = createMachine();
  m.requestStart();
  m.pullCable();
  m.toggleBypass();
  assert.equal(m.getState().systemState, STATES.EMERGENCIA_ACIONADA);
});

test('todo evento de segurança registra a referência normativa no log', () => {
  const m = createMachine();
  m.requestStart();
  m.openProtection();
  const entry = m.getState().log[0];
  assert.match(entry.ref, /12\.5/, 'a parada por intertravamento deve citar 12.5');
});
