(function(window){
  const STATES = Object.freeze({
    PARADO_SEGURO: 'PARADO_SEGURO',
    OPERANDO: 'OPERANDO',
    EMERGENCIA_ACIONADA: 'EMERGENCIA_ACIONADA',
    AGUARDANDO_REARME: 'AGUARDANDO_REARME',
    PROTECAO_ABERTA: 'PROTECAO_ABERTA',
    PROTECAO_BURLADA: 'PROTECAO_BURLADA'
  });

  const CABLE = Object.freeze({
    TENSIONED_OK: 'TENSIONED_OK',
    ACIONADO: 'ACIONADO',
    ROMPIDO_OU_FROUXO: 'ROMPIDO_OU_FROUXO'
  });

  // Citações conferidas contra o texto oficial da NR-12 (redação atualizada
  // até a Portaria MTP nº 4.219/2022), publicado em gov.br.
  const norms = {
    estop_prevalence: '12.6.3(d)',
    estop_availability: '12.6.3(f)',
    estop_retained: '12.6.5',
    estop_desact_manual: '12.6.5.1',
    estop_rearm: '12.6.8',
    cable_failsafe: '12.6.6(a)',
    cable_along_extent: '12.8.7',
    safety_reset_manual: '12.5.3',
    stop_held_until_safe: '12.5.3.1',
    protection_stop: '12.5.7(b)',
    protection_no_auto_start: '12.5.7(c)',
    protection_interlock: '12.5.6(a)',
    annexIV_bypass: 'Anexo IV (Glossário: burla)',
    annexIV_rearm: 'Anexo IV (Glossário: rearme manual)'
  };

  function createMachine() {
    const subscribers = [];
    function notify() { subscribers.forEach(s=>s(getView())); }

    const internal = {
      systemState: STATES.PARADO_SEGURO,
      power: false,
      protectionClosed: true,
      bypassed: false,
      cableState: CABLE.TENSIONED_OK,
      awaitingRearm: false,
      log: []
    };

    function pushLog(text, ref){
      internal.log.unshift({text, ref, ts: new Date().toISOString()});
      if(internal.log.length>200) internal.log.pop();
    }

    function getView(){
      return {
        STATES, CABLE,
        systemState: internal.systemState,
        power: internal.power,
        protectionClosed: internal.protectionClosed,
        bypassed: internal.bypassed,
        cableState: internal.cableState,
        awaitingRearm: internal.awaitingRearm,
        log: internal.log.slice()
      };
    }

    function cableTriggered(){
      return internal.cableState !== CABLE.TENSIONED_OK;
    }

    function canStart(){
      if(internal.awaitingRearm) return false;
      if(cableTriggered()) return false;
      if(!internal.protectionClosed && !internal.bypassed) return false;
      return true;
    }

    // Deriva o estado exibido a partir das condições reais, em ordem de
    // prevalência: emergência primeiro (12.6.3(d)), depois burla, proteção.
    function resolveState(){
      if(cableTriggered()) return STATES.EMERGENCIA_ACIONADA;
      if(internal.bypassed) return STATES.PROTECAO_BURLADA;
      if(!internal.protectionClosed) return STATES.PROTECAO_ABERTA;
      if(internal.awaitingRearm) return STATES.AGUARDANDO_REARME;
      return internal.power ? STATES.OPERANDO : STATES.PARADO_SEGURO;
    }

    // Corta a energia e exige rearme manual. Todo caminho de parada por
    // segurança passa por aqui, para que nenhum deles religue sozinho.
    function tripStop(){
      internal.power = false;
      internal.awaitingRearm = true;
    }

    function requestStart(){
      if(cableTriggered()){
        pushLog('Comando Ligar rejeitado: emergência ativa',
          `${norms.estop_prevalence}, ${norms.estop_availability}`);
        tripStop();
        internal.systemState = resolveState();
        notify();
        return false;
      }
      if(!internal.protectionClosed && !internal.bypassed){
        pushLog('Comando Ligar rejeitado: proteção aberta (intertravamento)', norms.protection_interlock);
        notify();
        return false;
      }
      if(internal.awaitingRearm){
        pushLog('Comando Ligar rejeitado: rearme manual pendente', norms.estop_rearm);
        notify();
        return false;
      }
      internal.power = true;
      internal.systemState = resolveState();
      pushLog('Transportador ligado', 'iniciado pelo usuário');
      notify();
      return true;
    }

    function stop(){
      internal.power = false;
      internal.systemState = resolveState();
      pushLog('Transportador desligado manualmente', 'controle de operação');
      notify();
    }

    function pullCable(){
      if(internal.cableState === CABLE.ROMPIDO_OU_FROUXO) return false;
      internal.cableState = CABLE.ACIONADO;
      tripStop();
      internal.systemState = resolveState();
      pushLog('Cabo de emergência acionado (puxado): parada aplicada',
        `${norms.estop_prevalence}, ${norms.estop_retained}, ${norms.cable_along_extent}`);
      notify();
      return true;
    }

    function releaseCable(){
      if(internal.cableState !== CABLE.ACIONADO) return false;
      internal.cableState = CABLE.TENSIONED_OK;
      internal.systemState = resolveState();
      pushLog('Cabo de emergência desacionado manualmente — ainda exige rearme', norms.estop_desact_manual);
      notify();
      return true;
    }

    function breakCable(){
      if(internal.cableState === CABLE.ROMPIDO_OU_FROUXO) return false;
      internal.cableState = CABLE.ROMPIDO_OU_FROUXO;
      tripStop();
      internal.systemState = resolveState();
      // 12.6.6(a): chaves tracionadas devem cessar automaticamente as funções
      // perigosas em caso de ruptura OU afrouxamento do cabo.
      pushLog('Cabo rompido/afrouxado: falha segura, parada aplicada',
        `${norms.cable_failsafe}, ${norms.estop_prevalence}`);
      notify();
      return true;
    }

    // Contrapartida de breakCable: sem ela o cabo rompido é irreversível e a
    // simulação fica presa em EMERGENCIA_ACIONADA. O reparo é a "correção do
    // evento" que o 12.6.8 exige antes de permitir o rearme.
    function repairCable(){
      if(internal.cableState !== CABLE.ROMPIDO_OU_FROUXO) return false;
      internal.cableState = CABLE.TENSIONED_OK;
      internal.systemState = resolveState();
      pushLog('Cabo reparado e retensionado — ainda exige rearme', norms.estop_rearm);
      notify();
      return true;
    }

    function openProtection(){
      if(!internal.protectionClosed) return false;
      internal.protectionClosed = false;
      if(internal.power && !internal.bypassed){
        tripStop();
        pushLog('Proteção aberta durante operação: parada (intertravamento)',
          `${norms.protection_interlock}, ${norms.protection_stop}`);
      } else {
        pushLog('Proteção aberta', 'acesso a zona de risco');
      }
      internal.systemState = resolveState();
      notify();
      return true;
    }

    function closeProtection(){
      if(internal.protectionClosed) return false;
      internal.protectionClosed = true;
      internal.systemState = resolveState();
      pushLog('Proteção fechada — NÃO reinicia automaticamente', norms.protection_no_auto_start);
      notify();
      return true;
    }

    function toggleBypass(){
      internal.bypassed = !internal.bypassed;
      if(internal.bypassed){
        pushLog('Proteção burlada — zona exposta (demonstração de risco)', norms.annexIV_bypass);
      } else {
        pushLog('Burla removida', norms.annexIV_bypass);
        // Sem a burla o intertravamento volta a valer: proteção aberta com
        // motor girando é condição de parada, não de retorno ao estado seguro.
        if(!internal.protectionClosed && internal.power){
          tripStop();
          pushLog('Intertravamento restabelecido com proteção aberta: parada aplicada',
            `${norms.protection_interlock}, ${norms.protection_stop}`);
        }
      }
      internal.systemState = resolveState();
      notify();
      return true;
    }

    // O rearme libera a partida; não executa a partida. Base normativa, Anexo IV
    // (Glossário) da NR-12: "Rearme manual: Função de segurança utilizada para
    // restaurar manualmente uma ou mais funções de segurança ANTES DE REINICIAR
    // uma máquina ou parte dela." Reiniciar é ato separado e posterior.
    // 12.5.3.1 mantém a condição de parada até haver condições seguras para o
    // rearme; 12.6.8 só o permite após a correção do evento que causou a parada.
    function rearm(){
      if(cableTriggered()){
        pushLog('Rearme bloqueado: cabo não está em condição de tensão correta', norms.estop_rearm);
        notify();
        return false;
      }
      if(!internal.protectionClosed && !internal.bypassed){
        pushLog('Rearme bloqueado: proteção aberta', norms.protection_interlock);
        notify();
        return false;
      }
      if(!internal.awaitingRearm){
        pushLog('Rearme sem efeito: não há parada de segurança pendente', norms.estop_rearm);
        notify();
        return false;
      }
      internal.awaitingRearm = false;
      internal.systemState = resolveState();
      pushLog('Rearme manual efetuado — funções de segurança restauradas, exige comando Ligar',
        `${norms.safety_reset_manual}, ${norms.estop_rearm}, ${norms.annexIV_rearm}`);
      notify();
      return true;
    }

    function getState(){
      return getView();
    }

    function subscribe(fn){
      subscribers.push(fn);
      fn(getView());
      return ()=>{ const i = subscribers.indexOf(fn); if(i>=0) subscribers.splice(i,1); };
    }

    return {
      STATES, CABLE, norms,
      requestStart, stop, pullCable, releaseCable, breakCable, repairCable,
      openProtection, closeProtection, toggleBypass, rearm,
      getState, subscribe
    };
  }

  window.StateMachine = createMachine();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createMachine, STATES, CABLE, norms };
  }
})(typeof window !== 'undefined' ? window : globalThis);
