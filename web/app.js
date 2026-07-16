// Integração com a máquina de estados isolada
const belt = document.getElementById('belt');
const gate = document.getElementById('gate');
const cable = document.getElementById('cable');
const hazard = document.getElementById('hazard');
const logEl = document.getElementById('log');

const statusPower = document.getElementById('stat-power');
const statusProt = document.getElementById('stat-protection');
const statusCable = document.getElementById('stat-cable');
const statusMode = document.getElementById('stat-mode');

const btnStart = document.getElementById('btn-start');
const btnStop = document.getElementById('btn-stop');
const btnPullCable = document.getElementById('btn-pull-cable');
const btnReleaseCable = document.getElementById('btn-release-cable');
const btnBreakCable = document.getElementById('btn-break-cable');
const btnRepairCable = document.getElementById('btn-repair-cable');
const btnOpenGate = document.getElementById('btn-open-gate');
const btnCloseGate = document.getElementById('btn-close-gate');
const btnBypass = document.getElementById('btn-bypass');
const btnRearm = document.getElementById('btn-rearm');

function renderLog(entries){
  logEl.innerHTML = '';
  entries.forEach(e=>{
    const li = document.createElement('li');
    li.textContent = `${e.text} — ${e.ref || ''}`;
    logEl.appendChild(li);
  });
}

function updateFromState(view){
  statusPower.textContent = `Motor: ${view.power ? 'OPERANDO' : 'PARADO'}`;
  statusProt.textContent = `Proteção: ${view.protectionClosed ? 'FECHADA' : 'ABERTA'}`;
  let cableLabel = view.cableState === view.CABLE.TENSIONED_OK ? 'ÍNTEGRO' : (view.cableState === view.CABLE.ACIONADO ? 'ACIONADO (RETÉM)' : 'ROMPIDO/FROUXO');
  statusCable.textContent = `Cabo: ${cableLabel}`;
  statusMode.textContent = `Modo: ${view.bypassed ? 'BURLA' : (view.awaitingRearm ? 'PARADA - AGUARDANDO REARME' : (view.systemState || 'SEGURO'))}`;

  gate.classList.toggle('closed', view.protectionClosed);
  gate.classList.toggle('open', !view.protectionClosed);
  cable.classList.toggle('intact', view.cableState === view.CABLE.TENSIONED_OK);
  cable.classList.toggle('triggered', view.cableState !== view.CABLE.TENSIONED_OK);
  hazard.style.opacity = view.bypassed ? '0.9' : (view.protectionClosed ? '0' : '0.6');
  belt.classList.toggle('running', view.power);

  renderLog(view.log);
}

btnStart.onclick = () => { window.StateMachine.requestStart(); };
btnStop.onclick = () => { window.StateMachine.stop(); };
btnPullCable.onclick = () => { window.StateMachine.pullCable(); };
btnReleaseCable.onclick = () => { window.StateMachine.releaseCable(); };
btnBreakCable.onclick = () => { window.StateMachine.breakCable(); };
btnRepairCable.onclick = () => { window.StateMachine.repairCable(); };
btnOpenGate.onclick = () => { window.StateMachine.openProtection(); };
btnCloseGate.onclick = () => { window.StateMachine.closeProtection(); };
btnBypass.onclick = () => { window.StateMachine.toggleBypass(); };
btnRearm.onclick = () => { window.StateMachine.rearm(); };

window.StateMachine.subscribe(updateFromState);
window.StateMachine.getState();
