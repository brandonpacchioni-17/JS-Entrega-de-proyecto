// Minesweeper
let ranking = JSON.parse(localStorage.getItem("ranking")) || [];

let startTime = 0;
let timerInterval = null;

let flagMode = false;

console.log("🔥 EL SCRIPT SE ESTÁ CARGANDO");

let filas = 12;
let columnas = 12;
let minasTotales = 10;

let tablero = [];
let juegoTerminado = false;
let celdasAbiertas = 0;

let tiempo = 0;
let intervaloTiempo = null;

const tableroHTML = document.getElementById("tablero");
const contadorMinas = document.getElementById("contador-minas");
const tiempoHTML = document.getElementById("tiempo");
const bestTimeHTML = document.getElementById("best-time");

const selectSize = document.getElementById("select-size");
const inputMinas = document.getElementById("input-minas");
const btnStart = document.getElementById("btn-start");
const btnRestart = document.getElementById("btn-restart");
const nivelBtns = document.querySelectorAll(".nivel");

btnStart.addEventListener("click", iniciarJuego);
btnRestart.addEventListener("click", reiniciarMismo);
const btnFlag = document.getElementById("flag-mode");

btnFlag.addEventListener("click", () => {
  flagMode = !flagMode;
  btnFlag.textContent = flagMode
    ? "🚩 Modo Bandera: ON"
    : "🚩 Modo Bandera: OFF";

  btnFlag.classList.toggle("activo");
});

nivelBtns.forEach((b) => {
  b.addEventListener("click", () => {
    const s = parseInt(b.dataset.size, 10);
    const m = parseInt(b.dataset.mines, 10);
    selectSize.value = s;
    inputMinas.value = Math.min(m, s * s - 1);
    iniciarJuego();
  });
});

// INICIAR juego nuevo con parámetros del usuario
function iniciarJuego() {
  filas = columnas = parseInt(selectSize.value, 10);
  minasTotales = parseInt(inputMinas.value, 10);

  if (isNaN(filas) || filas < 2) filas = 8;
  if (isNaN(minasTotales) || minasTotales < 1) minasTotales = 1;
  if (minasTotales >= filas * columnas) minasTotales = filas * columnas - 1;

  // reset estado
  tablero = [];
  juegoTerminado = false;
  celdasAbiertas = 0;
  tiempo = 0;
  clearInterval(intervaloTiempo);
  intervaloTiempo = null;
  tiempoHTML.textContent = `Tiempo: 0s`;

  tableroHTML.style.gridTemplateColumns = `repeat(${columnas}, 1fr)`;

  crearTablero();
  ponerMinas();
  calcularNumeros();
  dibujarTablero();
  actualizarContadorMinas();
  mostrarMejorTiempo();
}

// reiniciar sin cambiar parámetros
function reiniciarMismo() {
  iniciarJuego();
}

// crear la estructura de datos
function crearTablero() {
  for (let f = 0; f < filas; f++) {
    tablero[f] = [];
    for (let c = 0; c < columnas; c++) {
      tablero[f][c] = {
        mina: false,
        abierta: false,
        bandera: false,
        numero: 0,
        f,
        c,
      };
    }
  }
}

// colocar minas aleatorias
function ponerMinas() {
  let puestas = 0;
  while (puestas < minasTotales) {
    const f = Math.floor(Math.random() * filas);
    const c = Math.floor(Math.random() * columnas);
    if (!tablero[f][c].mina) {
      tablero[f][c].mina = true;
      puestas++;
    }
  }
}

function calcularNumeros() {
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      if (tablero[f][c].mina) continue;
      let count = 0;
      for (let df = -1; df <= 1; df++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nf = f + df,
            nc = c + dc;
          if (
            nf >= 0 &&
            nf < filas &&
            nc >= 0 &&
            nc < columnas &&
            tablero[nf][nc].mina
          )
            count++;
        }
      }
      tablero[f][c].numero = count;
    }
  }
}

// dibujar DOM del tablero
function dibujarTablero() {
  tableroHTML.innerHTML = "";
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      const div = document.createElement("div");
      div.className = "celda";
      div.id = `c-${f}-${c}`;
      div.setAttribute("role", "button");
      div.dataset.f = f;
      div.dataset.c = c;

      // click izquierdo
      div.addEventListener("click", (e) => {
        // 📌 Si el modo bandera está activado → colocar o quitar bandera
        if (flagMode) {
          toggleBandera(
            parseInt(div.dataset.f, 10),
            parseInt(div.dataset.c, 10)
          );
          return;
        }

        // 📌 Click normal → abrir celda
        abrirCelda(parseInt(div.dataset.f, 10), parseInt(div.dataset.c, 10));
      });

      // click derecho: bandera
      div.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        toggleBandera(parseInt(div.dataset.f, 10), parseInt(div.dataset.c, 10));
      });

      tableroHTML.appendChild(div);
    }
  }
}

function iniciarTemporizador() {
  if (intervaloTiempo) return;
  intervaloTiempo = setInterval(() => {
    tiempo++;
    tiempoHTML.textContent = `Tiempo: ${tiempo}s`;
  }, 1000);
}

function abrirCelda(f, c) {
  if (juegoTerminado) return;

  const cell = tablero[f][c];
  const el = document.getElementById(`c-${f}-${c}`);
  if (!cell || cell.abierta || cell.bandera) return;

  if (!intervaloTiempo) iniciarTemporizador();

  cell.abierta = true;
  celdasAbiertas++;
  el.classList.add("abierta");

  if (cell.mina) {
    el.classList.add("mina");
    el.textContent = "💣";
    gameOver(false);
    return;
  }

  if (cell.numero > 0) {
    el.textContent = cell.numero;
    el.dataset.num = cell.numero;
  } else {
    expandirVacias(f, c);
  }

  comprobarVictoria();
}

// RANKING GLOBAL TOP 5
function guardarResultado(tiempo, filas, columnas) {
  const key = `ranking_${filas}x${columnas}`;
  let lista = JSON.parse(localStorage.getItem(key) || "[]");

  lista.push(tiempo);
  lista.sort((a, b) => a - b);

  if (lista.length > 5) lista = lista.slice(0, 5);

  localStorage.setItem(key, JSON.stringify(lista));
}

function obtenerRanking(filas, columnas) {
  const key = `ranking_${filas}x${columnas}`;
  return JSON.parse(localStorage.getItem(key) || "[]");
}

function mostrarRanking() {
  const lista = obtenerRanking(filas, columnas);
  const ul = document.getElementById("ranking-list");
  ul.innerHTML = "";

  if (lista.length === 0) {
    ul.innerHTML = "<li>--</li>";
    return;
  }

  lista.forEach((t, i) => {
    const li = document.createElement("li");
    li.textContent = `${i + 1}. ${t}s`;
    ul.appendChild(li);
  });
}

function expandirVacias(f, c) {
  for (let df = -1; df <= 1; df++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nf = f + df,
        nc = c + dc;
      if (nf >= 0 && nf < filas && nc >= 0 && nc < columnas) {
        const vecino = tablero[nf][nc];
        const el = document.getElementById(`c-${nf}-${nc}`);
        if (!vecino.abierta && !vecino.bandera) {
          vecino.abierta = true;
          celdasAbiertas++;
          el.classList.add("abierta");
          if (vecino.numero > 0) {
            el.textContent = vecino.numero;
            el.dataset.num = vecino.numero;
          } else {
            expandirVacias(nf, nc);
          }
        }
      }
    }
  }
}

// poner o quitar bandera (click derecho)
function toggleBandera(f, c) {
  if (juegoTerminado) return;
  const cell = tablero[f][c];
  const el = document.getElementById(`c-${f}-${c}`);
  if (!cell || cell.abierta) return;

  cell.bandera = !cell.bandera;
  if (cell.bandera) {
    el.classList.add("bandera");
    el.textContent = "🚩";
  } else {
    el.classList.remove("bandera");
    el.textContent = "";
  }
  actualizarContadorMinas();
}

function actualizarContadorMinas() {
  const banderas = tablero.flat().filter((s) => s.bandera).length;
  contadorMinas.textContent = `Minas: ${minasTotales - banderas}`;
}

function revelarMinas() {
  tablero.flat().forEach((cell) => {
    if (cell.mina) {
      const el = document.getElementById(`c-${cell.f}-${cell.c}`);
      if (el) {
        el.classList.add("mina");
        el.textContent = "💣";
      }
    }
  });
}

function gameOver(victoria) {
  juegoTerminado = true;
  clearInterval(intervaloTiempo);

  if (!victoria) {
    revelarMinas();
    setTimeout(() => alert("💥 Game Over — pisaste una mina"), 30);
  } else {
    guardarMejorTiempo();
    setTimeout(() => alert(`🎉 ¡Felicidades! Ganaste en ${tiempo}s`), 30);
    guardarResultado(tiempo, filas, columnas);
    mostrarRanking();
  }
}

function comprobarVictoria() {
  if (celdasAbiertas === filas * columnas - minasTotales) {
    gameOver(true);
  }
}

function guardarMejorTiempo() {
  const key = `mines_best_${filas}x${columnas}`;
  const prev = localStorage.getItem(key);

  if (!prev || tiempo < parseInt(prev, 10)) {
    localStorage.setItem(key, tiempo.toString());
    bestTimeHTML.textContent = `Mejor (por tamaño): ${tiempo}s`;
  }
}

function mostrarMejorTiempo() {
  const key = `mines_best_${filas}x${columnas}`;
  const prev = localStorage.getItem(key);
  bestTimeHTML.textContent = prev
    ? `Mejor tiempo: ${prev}s`
    : "Mejor tiempo: --";
}

iniciarJuego();
actualizarRanking();
