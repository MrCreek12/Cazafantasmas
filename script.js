document.addEventListener('DOMContentLoaded', () => {

  // ==============================================
  // ===== LÓGICA DE LA PANTALLA DE INICIO =====
  // ==============================================
  const startScreen = document.getElementById('start-screen');
  const startButton = document.getElementById('start-button');
  
  // ==============================================
  // ===== AUDIO: DECLARACIÓN DE SONIDOS =====
  // ==============================================
  // Música de fondo (se repetirá en bucle)
  const bgMusic = new Audio('BackgroundGhost.mp3'); 
  bgMusic.loop = true;
  bgMusic.volume = 0.3; // Volumen inicial

  // Efectos de sonido
  const startSound = new Audio('sonido_empezar.mp3');
  const arrowSound = new Audio('sfxButton.wav');
  const captureCorrectSound = new Audio('sfxCorrect.wav');
  const captureWrongSound = new Audio('IncorrectCatch.mp3');
  const victorySound = new Audio('sfxWin.wav');
  
  // Sonido especial para la carga (también en bucle)
  const chargeSound = new Audio('ChargingSound.mp3');
  chargeSound.loop = true;
  chargeSound.volume = 0.6;
  
  // Agrupar todos los efectos de sonido para control de volumen
  const sfxSounds = [startSound, arrowSound, captureCorrectSound, captureWrongSound, victorySound, chargeSound];
  
  // Función para reproducir sonidos cortos desde el principio
  function playSound(sound) {
    sound.currentTime = 0; // Reinicia el sonido para que se pueda repetir rápidamente
    sound.play();
  }
  // ==============================================
  // ===== FIN DE LA DECLARACIÓN DE AUDIO =====
  // ==============================================

  startButton.addEventListener('click', () => {
    playSound(startSound);
    bgMusic.play().catch(e => console.error("La reproducción automática de música fue bloqueada por el navegador. Se requiere interacción del usuario.", e));
    startScreen.style.display = 'none';
    initGame();
  });

  // =======================================================================
  // == CONFIGURACIÓN PRINCIPAL DEL JUEGO ==
  // =======================================================================
  const gameConfig = {
     themeName: "Cazador de Fantasmas Químicos",
     targetGroup: "metal", 
     groups: [
       {
         id: "metal",
         displayName: "Metales",
         feedbackName: "un Metal",
         items: ["Hierro", "Oro", "Cobre", "Plata", "Litio", "Sodio"]
       },
       {
         id: "noMetal",
         displayName: "No Metales",
         feedbackName: "un No Metal",
         items: ["Oxígeno", "Carbono", "Nitrógeno", "Azufre", "Cloro", "Helio"]
       }
     ]
  };
  // =======================================================================
  // == FIN DE LA CONFIGURACIÓN ==
  // =======================================================================

  // --- CONSTANTES Y ELEMENTOS DEL DOM ---
  const HUNT_TIME = 1000;
  const NUMBER_OF_GHOSTS = 5; // Por habitación

  const cuarto = document.getElementById('cuarto-oscuro');
  const ghostContainer = document.getElementById('ghost-container');
  const scoreDisplay = document.getElementById('score');
  const roomTitle = document.getElementById('room-title');
  const playerDot = document.getElementById('player-dot');
  const leftArrow = document.getElementById('arrow-left');
  const rightArrow = document.getElementById('arrow-right');
  const missionDisplay = document.getElementById('mission-display');
  const feedbackMessage = document.getElementById('feedback-message');
  const endScreen = document.getElementById('end-screen');
  
  // =========================================================
  // ===== ELEMENTOS Y VARIABLES PARA LA PAUSA =====
  // =========================================================
  const pauseButton = document.getElementById('pause-button');
  const pauseMenu = document.getElementById('pause-menu');
  const resumeButton = document.getElementById('resume-button');
  const musicSlider = document.getElementById('music-slider');
  const sfxSlider = document.getElementById('sfx-slider');
  
  let isPaused = false;
  let pauseStartTime = 0;
  // =========================================================
  
  // --- VARIABLES DE ESTADO DEL JUEGO ---
  let score = 0;
  let mistakes = 0; // <<< NUEVO: Variable para contar los errores
  let currentRoom = 0;
  let startTime;
  let elapsedTime = 0;
  let capturedGhosts = [];
  let availableGhosts = [];
  let totalTargets = 0;
  const collectedDisplay = document.createElement('div');
  collectedDisplay.id = 'collected-display';
  collectedDisplay.style.position = 'fixed';
  collectedDisplay.style.top = '120px';
  collectedDisplay.style.left = '50%';
  collectedDisplay.style.transform = 'translateX(-50%)';
  collectedDisplay.style.fontSize = '1.3em';
  collectedDisplay.style.color = '#a0e9ff';
  collectedDisplay.style.textShadow = '0 0 6px black';
  collectedDisplay.style.fontWeight = 'bold';
  collectedDisplay.style.zIndex = '999';
  document.body.appendChild(collectedDisplay);

  const rooms = [
    { name: "SALÓN PRINCIPAL", background: "url('https://static.vecteezy.com/system/resources/previews/021/795/410/non_2x/dark-house-hallway-wood-interior-cartoon-free-vector.jpg')" },
    { name: "BIBLIOTECA ENCANTADA", background: "url('https://static.vecteezy.com/system/resources/previews/023/865/028/non_2x/cartoon-library-interior-with-bookshelf-background-free-vector.jpg')" },
    { name: "SÓTANO SOMBRÍO", background: "url('https://static.vecteezy.com/system/resources/previews/046/584/867/non_2x/basement-room-interior-background-banner-for-game-design-abandoned-cellar-with-wooden-broken-staircase-old-laundry-machine-boxes-and-shelves-cracked-walls-with-cobweb-cartoon-illustration-vector.jpg')" }
  ];

  const dotPositions = [
    { top: '38px', right: '58px' },
    { top: '85px', right: '87px' },
    { top: '85px', right: '35px' }
  ];

  function formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function prepareUniqueGhosts() {
    const targetGroup = gameConfig.groups.find(g => g.id === gameConfig.targetGroup);
    if (!targetGroup) return console.error("Grupo objetivo no válido");

    availableGhosts = [...targetGroup.items];
    totalTargets = availableGhosts.length;
    updateCollectedDisplay();
  }

  function updateCollectedDisplay() {
    collectedDisplay.textContent = `${capturedGhosts.length}/${totalTargets} fantasmas capturados`;
  }

  function spawnGhost(roomIndex) {
    const ghost = document.createElement('div');
    ghost.classList.add('ghost');
    ghost.dataset.room = roomIndex;

    let selectedGroup, tag;
    const isTargetRoom = Math.random() < 0.7; 

    if (availableGhosts.length > 0 && isTargetRoom) {
      selectedGroup = gameConfig.groups.find(g => g.id === gameConfig.targetGroup);
      tag = availableGhosts.pop(); 
    } else {
      const otherGroups = gameConfig.groups.filter(g => g.id !== gameConfig.targetGroup);
      selectedGroup = otherGroups[Math.floor(Math.random() * otherGroups.length)];
      tag = selectedGroup.items[Math.floor(Math.random() * selectedGroup.items.length)];
    }

    ghost.dataset.type = selectedGroup.id;
    ghost.dataset.tag = tag;

    const tagElement = document.createElement('span');
    tagElement.textContent = tag;
    tagElement.classList.add('ghost-tag');
    ghost.appendChild(tagElement);
    
    const maxX = window.innerWidth - 100;
    const maxY = window.innerHeight - 160;
    ghost.style.left = `${Math.random() * maxX}px`;
    ghost.style.top = `${Math.random() * maxY}px`;

    let huntTimer = null;

    ghost.addEventListener('mouseover', () => {
      if (isPaused) return; // No hacer nada si está en pausa
      chargeSound.play();
      ghost.classList.add('charging');
      huntTimer = setTimeout(() => catchGhost(ghost), HUNT_TIME);
    });

    ghost.addEventListener('mouseout', () => {
      if (isPaused) return; // No hacer nada si está en pausa
      chargeSound.pause();
      chargeSound.currentTime = 0;
      ghost.classList.remove('charging');
      if (huntTimer) clearTimeout(huntTimer);
    });

    ghostContainer.appendChild(ghost);

    let dirX = (Math.random() - 0.5);
    let dirY = (Math.random() - 0.5);

    function move() {
      if (ghost.classList.contains('popped')) return;

      // Congelar movimiento si el juego está en pausa
      if (!isPaused) {
        let x = parseFloat(ghost.style.left);
        let y = parseFloat(ghost.style.top);
        x += dirX; y += dirY;
        if (x <= 0 || x >= maxX) dirX *= -1;
        if (y <= 0 || y >= maxY) dirY *= -1;
        ghost.style.left = `${x}px`;
        ghost.style.top = `${y}px`;
        if (Math.random() < 0.02) {
          dirX = (Math.random() - 0.5);
          dirY = (Math.random() - 0.5);
        }
      }
      requestAnimationFrame(move);
    }
    requestAnimationFrame(move);
  }

  function catchGhost(ghost) {
    chargeSound.pause();
    chargeSound.currentTime = 0;

    const ghostType = ghost.dataset.type;

    if (ghostType === gameConfig.targetGroup) {
      playSound(captureCorrectSound);
      
      const tag = ghost.dataset.tag;
      if (!capturedGhosts.includes(tag)) {
        capturedGhosts.push(tag);
        showFeedback("¡Fantasma capturado!");
        updateCollectedDisplay();

        if (capturedGhosts.length === totalTargets) {
          showFeedback("¡Todos los fantasmas capturados!");
          endGame();
          return;
        }
      }
      score=score+10;
      scoreDisplay.textContent = `Puntaje: ${score}`;
    } else {
      playSound(captureWrongSound);
      const caughtGroup = gameConfig.groups.find(g => g.id === ghostType);
      showFeedback(`¡Cuidado! Atrapaste ${caughtGroup.feedbackName}.`);
      mistakes++; // <<< NUEVO: Incrementamos el contador de errores
    }

    ghost.classList.remove('charging');
    ghost.classList.add('popped');
    
    setTimeout(() => {
      ghost.remove();
      spawnGhost(parseInt(ghost.dataset.room));
    }, 500);
  }

  function showFeedback(message) {
    feedbackMessage.textContent = message;
    feedbackMessage.classList.add('show');
    
    setTimeout(() => {
      feedbackMessage.classList.remove('show');
    }, 2000);
  }

  function setMissionDisplay() {
    const missionGroup = gameConfig.groups.find(g => g.id === gameConfig.targetGroup);
    
    if (missionGroup) {
      const missionText = missionGroup.displayName;
      missionDisplay.textContent = `Misión: ¡Atrapa los fantasmas ${missionText}!`;
    } else {
      console.error("Error: El 'targetGroup' en la configuración no es válido.");
      missionDisplay.textContent = "Error de configuración de misión.";
    }
  }
  
  function showRoom(index) {
    currentRoom = index;
    const room = rooms[index];
    cuarto.style.backgroundImage = room.background;

    roomTitle.textContent = room.name;
    roomTitle.classList.remove('fade-in');
    void roomTitle.offsetWidth;
    roomTitle.classList.add('fade-in');

    document.querySelectorAll('.ghost').forEach(g => {
      g.style.display = g.dataset.room == index ? 'flex' : 'none';
    });

    const pos = dotPositions[index];
    playerDot.style.top = pos.top;
    playerDot.style.right = pos.right;
    playerDot.style.left = 'auto';
  }

  function initGame() {
    startTime = Date.now();
    isPaused = false; 
    score = 0; // <<< MODIFICADO: Reiniciar score
    mistakes = 0; // <<< MODIFICADO: Reiniciar errores
    capturedGhosts = []; // <<< MODIFICADO: Reiniciar fantasmas capturados
    prepareUniqueGhosts();
    document.title = gameConfig.themeName;
    setMissionDisplay();
    ghostContainer.innerHTML = ''; 
    for (let r = 0; r < rooms.length; r++) {
      for (let i = 0; i < NUMBER_OF_GHOSTS; i++) {
        spawnGhost(r);
      }
    }
    showRoom(0);
  }

  // --- EVENT LISTENERS ---
  
  document.addEventListener('mousemove', (e) => {
    if (isPaused) return; 
    cuarto.style.setProperty('--mouse-x', `${e.clientX}px`);
    cuarto.style.setProperty('--mouse-y', `${e.clientY}px`);
  });

  leftArrow.addEventListener('click', () => {
    if (isPaused) return; 
    playSound(arrowSound);
    const newRoom = (currentRoom - 1 + rooms.length) % rooms.length;
    showRoom(newRoom);
  });
  
  rightArrow.addEventListener('click', () => {
    if (isPaused) return;
    playSound(arrowSound);
    const newRoom = (currentRoom + 1) % rooms.length;
    showRoom(newRoom);
  });

  function endGame() {
    bgMusic.pause();
    bgMusic.currentTime = 0;
    playSound(victorySound);
    
    const endTime = Date.now();
    elapsedTime = endTime - startTime;

    const finalScore = document.getElementById('final-score');
    const finalTime = document.getElementById('final-time');

    finalScore.textContent = score;
    finalTime.textContent = formatTime(elapsedTime);
    
    // <<< ==========================================================
    // <<< NUEVO: CREACIÓN Y CONSOLE LOG DEL JSON CON ESTADÍSTICAS
    // <<< ==========================================================
    const gameStats = {
      evento: "FinDeJuego",
      timestamp: new Date().toISOString(),
      estadisticasJugador: {
        puntuacionFinal: score,
        tiempoTotalMs: elapsedTime,
        tiempoTotalFormateado: formatTime(elapsedTime),
        fantasmasUnicosCapturados: capturedGhosts.length,
        totalFantasmasObjetivo: totalTargets,
        listaFantasmasCapturados: capturedGhosts,
        erroresCometidos: mistakes,
      },
      configuracionPartida: {
        tema: gameConfig.themeName,
        grupoObjetivo: gameConfig.targetGroup,
      }
    };
    
    // Mostramos el JSON en la consola de una forma legible
    console.log("--- ESTADÍSTICAS FINALES DE LA PARTIDA ---");
    console.log(JSON.stringify(gameStats, null, 2));
    // <<< ==========================================================
    // <<< FIN DEL BLOQUE NUEVO
    // <<< ==========================================================

    endScreen.style.display = 'flex';
    endScreen.classList.add('show');
  }

  document.getElementById('restart-button').addEventListener('click', () => {
    playSound(startSound);
    bgMusic.play();
    
    // Se mueven los reinicios de estado a initGame para no repetir código
    scoreDisplay.textContent = `Puntaje: 0`; // Reiniciamos visualmente
    ghostContainer.innerHTML = '';
    endScreen.style.display = 'none';
    endScreen.classList.remove('show');
    initGame();
  });

  document.getElementById('home-button').addEventListener('click', () => {
    playSound(startSound);

    // Se mueven los reinicios de estado a initGame
    scoreDisplay.textContent = `Puntaje: 0`;
    ghostContainer.innerHTML = '';
    endScreen.style.display = 'none';
    endScreen.classList.remove('show');
    startScreen.style.display = 'flex';
  });
  
  // ==============================================
  // ===== LÓGICA DE PAUSA Y VOLUMEN =====
  // ==============================================
  function togglePause() {
    isPaused = !isPaused;
    
    if (isPaused) {
      pauseStartTime = Date.now(); 
      bgMusic.pause();
      chargeSound.pause();
      pauseMenu.style.display = 'flex';
      document.body.classList.add('game-paused'); 
    } else {
      const pausedDuration = Date.now() - pauseStartTime; 
      startTime += pausedDuration; 
      bgMusic.play();
      pauseMenu.style.display = 'none';
      document.body.classList.remove('game-paused'); 
    }
  }

  pauseButton.addEventListener('click', togglePause);
  resumeButton.addEventListener('click', togglePause);
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && startScreen.style.display === 'none' && endScreen.style.display === 'none') {
      togglePause();
    }
  });

  musicSlider.addEventListener('input', (e) => {
    bgMusic.volume = e.target.value;
  });

  sfxSlider.addEventListener('input', (e) => {
    const newVolume = parseFloat(e.target.value);
    sfxSounds.forEach(sound => {
      sound.volume = newVolume;
    });
  });

  musicSlider.value = bgMusic.volume;
  sfxSlider.value = captureCorrectSound.volume; 
});