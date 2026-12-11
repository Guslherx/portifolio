// Verifica se a pessoa prefere menos animação (configuração do sistema)
const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// =========================================================
// 1. PAINÉIS: abrir ao clicar num trono, fechar no × ou fora
// =========================================================
const tronos = document.querySelectorAll(".trono");

tronos.forEach((trono) => {
  trono.addEventListener("click", () => {
    // Se o trono acabou de ser arrastado, o "clique" do soltar não abre o painel
    if (trono.dataset.arrastou === "sim") {
      trono.dataset.arrastou = "";
      return;
    }

    const painel = document.getElementById(trono.dataset.painel);
    painel.showModal();
    // Sempre abre no topo (com o X visível), mesmo que antes tenha sido rolada
    painel.scrollTop = 0;
  });
});

const paineis = document.querySelectorAll(".painel");

paineis.forEach((painel) => {
  painel.querySelector(".fechar").addEventListener("click", () => {
    painel.close();
  });

  // Clicou no fundo escuro (no próprio dialog, fora do conteúdo)
  // Obs.: a tecla Esc já fecha sozinha, porque é um <dialog>
  painel.addEventListener("click", (evento) => {
    if (evento.target === painel) {
      painel.close();
    }
  });
});

// =========================================================
// 2. PARTÍCULAS: pontinhos de luz subindo pelo salão
// =========================================================
const containerParticulas = document.querySelector(".particulas");
const coresParticulas = ["#4da3ff", "#a970ff", "#36d6c3"];
const quantidade = 40;

if (!movimentoReduzido) {
  for (let i = 0; i < quantidade; i++) {
    const particula = document.createElement("span");

    // Cada partícula ganha posição, tamanho, velocidade e cor aleatórios
    particula.style.setProperty("--esq", Math.random() * 100 + "%");
    particula.style.setProperty("--tam", 2 + Math.random() * 3 + "px");
    particula.style.setProperty("--dur", 8 + Math.random() * 10 + "s");
    particula.style.setProperty("--atraso", -Math.random() * 18 + "s");
    particula.style.setProperty("--cor-p", coresParticulas[i % coresParticulas.length]);

    containerParticulas.appendChild(particula);
  }
}

// =========================================================
// 3. NOTIFICAÇÃO DE ENTRADA com efeito de digitação
// =========================================================
const notificacao = document.querySelector(".notificacao");
const textoDigitado = notificacao.querySelector(".notificacao-texto");
const textoLeitor = notificacao.querySelector(".leitor-de-tela");
const mensagem = "Você entrou no Salão dos Tronos. Clique num trono para abrir, ou arraste para movê-lo.";

function esconderNotificacao(depoisDe) {
  setTimeout(() => notificacao.classList.add("sumir"), depoisDe);
}

function digitar(posicao) {
  textoDigitado.textContent = mensagem.slice(0, posicao);

  if (posicao < mensagem.length) {
    setTimeout(() => digitar(posicao + 1), 35); // próxima letra
  } else {
    esconderNotificacao(3500);
  }
}

setTimeout(() => {
  notificacao.classList.add("visivel");
  textoLeitor.textContent = mensagem; // leitores de tela recebem a frase inteira

  if (movimentoReduzido) {
    textoDigitado.textContent = mensagem;
    esconderNotificacao(5000);
  } else {
    digitar(0);
  }
}, 700);

// =========================================================
// 4. TRONOS FLUTUANTES: arrastar, inclinar em 3D e voltar
// =========================================================
// Só em telas grandes com mouse: no celular, arrastar atrapalharia a rolagem.
const telaGrande = window.matchMedia("(min-width: 701px)");

const LIMIAR_ARRASTO = 6;  // px: menos que isso conta como clique
const MOLA = 0.02;         // força que puxa o trono de volta pro lugar
const ATRITO = 0.88;       // quanto da velocidade sobra a cada quadro
const INCLINACAO_MAX = 28; // inclinação máxima em graus

// Posição do mouse na tela, de -1 a 1 (usada no parallax)
const mouse = { x: 0, y: 0 };
const parallax = { x: 0, y: 0 }; // versão suavizada de "mouse"

// Cada trono guarda seu próprio estado físico
const estados = [...tronos].map((trono, indice) => ({
  trono,
  profundidade: [0.7, 1, 0.85][indice] ?? 1, // tronos "mais perto" mexem mais no parallax
  x: 0, y: 0,          // deslocamento em relação ao lugar original
  vx: 0, vy: 0,        // velocidade
  rx: 0, ry: 0,        // inclinação atual
  hoverX: 0, hoverY: 0, // inclinação desejada pelo mouse em cima
  escala: 1,
  arrastando: false,
  inicio: { x: 0, y: 0 },
  origem: { x: 0, y: 0 },
  ultimo: { x: 0, y: 0 },
}));

function limitar(valor, maximo) {
  return Math.max(-maximo, Math.min(maximo, valor));
}

estados.forEach((estado) => {
  const { trono } = estado;

  trono.addEventListener("pointerdown", (evento) => {
    if (!telaGrande.matches || evento.pointerType === "touch") return;

    estado.arrastando = true;
    trono.dataset.arrastou = "";
    estado.inicio = { x: evento.clientX, y: evento.clientY };
    estado.origem = { x: estado.x, y: estado.y };
    estado.ultimo = { x: evento.clientX, y: evento.clientY };

    // Continua recebendo o movimento mesmo se o mouse sair do trono
    trono.setPointerCapture(evento.pointerId);
  });

  trono.addEventListener("pointermove", (evento) => {
    if (estado.arrastando) {
      const dx = evento.clientX - estado.inicio.x;
      const dy = evento.clientY - estado.inicio.y;

      // Passou do limiar: agora é arrasto, não clique
      if (trono.dataset.arrastou !== "sim" && Math.hypot(dx, dy) > LIMIAR_ARRASTO) {
        trono.dataset.arrastou = "sim";
        trono.classList.add("arrastando");
      }

      if (trono.dataset.arrastou === "sim") {
        estado.x = estado.origem.x + dx;
        estado.y = estado.origem.y + dy;
        estado.vx = evento.clientX - estado.ultimo.x;
        estado.vy = evento.clientY - estado.ultimo.y;
      }

      estado.ultimo = { x: evento.clientX, y: evento.clientY };
    } else {
      // Mouse por cima: o trono inclina na direção do cursor
      const caixa = trono.getBoundingClientRect();
      const relX = (evento.clientX - (caixa.left + caixa.width / 2)) / caixa.width;
      const relY = (evento.clientY - (caixa.top + caixa.height / 2)) / caixa.height;
      estado.hoverY = relX * 30;
      estado.hoverX = -relY * 30;
    }
  });

  function soltar() {
    if (!estado.arrastando) return;
    estado.arrastando = false;
    trono.classList.remove("arrastando");
  }

  trono.addEventListener("pointerup", soltar);
  trono.addEventListener("pointercancel", soltar);
  trono.addEventListener("pointerleave", () => {
    estado.hoverX = 0;
    estado.hoverY = 0;
  });
});

window.addEventListener("pointermove", (evento) => {
  mouse.x = (evento.clientX / window.innerWidth - 0.5) * 2;
  mouse.y = (evento.clientY / window.innerHeight - 0.5) * 2;
});

// Laço de animação: roda ~60 vezes por segundo
function animar() {
  if (telaGrande.matches) {
    // Parallax suave: aproxima aos poucos da posição do mouse
    parallax.x += (mouse.x - parallax.x) * 0.06;
    parallax.y += (mouse.y - parallax.y) * 0.06;
    document.body.style.setProperty("--px", parallax.x.toFixed(3));
    document.body.style.setProperty("--py", parallax.y.toFixed(3));

    estados.forEach((estado) => {
      if (estado.arrastando) {
        // Segurando: a velocidade vai diminuindo se o mouse parar
        estado.vx *= 0.8;
        estado.vy *= 0.8;
      } else {
        // Solto: a mola puxa de volta e o atrito freia (física simples)
        estado.vx += -estado.x * MOLA;
        estado.vy += -estado.y * MOLA;
        estado.vx *= ATRITO;
        estado.vy *= ATRITO;
        estado.x += estado.vx;
        estado.y += estado.vy;
      }

      // Inclinação = movimento + mouse por cima, sempre com transição suave
      const alvoRX = limitar(-estado.vy * 1.5 + estado.hoverX, INCLINACAO_MAX);
      const alvoRY = limitar(estado.vx * 1.5 + estado.hoverY, INCLINACAO_MAX);
      estado.rx += (alvoRX - estado.rx) * 0.15;
      estado.ry += (alvoRY - estado.ry) * 0.15;

      const alvoEscala = estado.arrastando && estado.trono.dataset.arrastou === "sim" ? 1.1 : 1;
      estado.escala += (alvoEscala - estado.escala) * 0.15;

      // Parallax do trono depende da sua "profundidade"
      const px = parallax.x * 18 * estado.profundidade;
      const py = parallax.y * 10 * estado.profundidade;

      const estilo = estado.trono.style;
      estilo.setProperty("--dx", (estado.x + px).toFixed(1) + "px");
      estilo.setProperty("--dy", (estado.y + py).toFixed(1) + "px");
      estilo.setProperty("--rx", estado.rx.toFixed(2) + "deg");
      estilo.setProperty("--ry", estado.ry.toFixed(2) + "deg");
      estilo.setProperty("--escala", estado.escala.toFixed(3));
    });
  }

  requestAnimationFrame(animar);
}

if (!movimentoReduzido) {
  requestAnimationFrame(animar);
}

// =========================================================
// 5. MÚSICA AMBIENTE gerada no navegador (Web Audio API)
// =========================================================
// Nenhum arquivo de áudio: o som é sintetizado com osciladores.
// Navegadores só permitem tocar som depois de um clique, por isso
// tudo é criado na primeira vez que o botão é apertado.
const botaoSom = document.querySelector(".botao-som");
const textoBotaoSom = botaoSom.querySelector(".botao-som-texto");

const VOLUME = 0.05; // bem baixo (1 = volume máximo)
let somLigado = false;
let ambiente = null;

// Cria um "eco de salão" (reverb) a partir de ruído que vai sumindo
function criarEco(contexto, segundos) {
  const tamanho = contexto.sampleRate * segundos;
  const buffer = contexto.createBuffer(2, tamanho, contexto.sampleRate);

  for (let canal = 0; canal < 2; canal++) {
    const dados = buffer.getChannelData(canal);
    for (let i = 0; i < tamanho; i++) {
      dados[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / tamanho, 3);
    }
  }
  return buffer;
}

function criarAmbiente() {
  const contexto = new AudioContext();

  // Volume geral: começa em 0 e sobe devagar (fade-in)
  const volumeGeral = contexto.createGain();
  volumeGeral.gain.value = 0;
  volumeGeral.connect(contexto.destination);

  const eco = contexto.createConvolver();
  eco.buffer = criarEco(contexto, 4);
  eco.connect(volumeGeral);

  // Filtro que deixa o som abafado, como se viesse de longe
  const filtro = contexto.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 900;
  filtro.connect(volumeGeral);
  filtro.connect(eco);

  // 1) Base: acorde grave e contínuo de Lá menor (Lá, Lá, Dó, Mi)
  const notasBase = [55, 110, 130.81, 164.81];

  notasBase.forEach((frequencia, i) => {
    const oscilador = contexto.createOscillator();
    oscilador.type = i === 0 ? "sine" : "triangle";
    oscilador.frequency.value = frequencia;
    oscilador.detune.value = (Math.random() - 0.5) * 8; // leve desafinação = som mais "vivo"

    const volumeNota = contexto.createGain();
    volumeNota.gain.value = i === 0 ? 0.5 : 0.12;

    // LFO: um oscilador bem lento que faz o volume "respirar"
    const lfo = contexto.createOscillator();
    lfo.frequency.value = 0.05 + i * 0.03;
    const intensidadeLfo = contexto.createGain();
    intensidadeLfo.gain.value = 0.06;
    lfo.connect(intensidadeLfo);
    intensidadeLfo.connect(volumeNota.gain);

    oscilador.connect(volumeNota);
    volumeNota.connect(filtro);
    oscilador.start();
    lfo.start();
  });

  // 2) Notas de cristal: tocam sozinhas em momentos aleatórios
  const escalaCristal = [440, 523.25, 587.33, 659.25, 783.99, 880]; // Lá menor pentatônica

  function tocarCristal() {
    if (somLigado) {
      const agora = contexto.currentTime;
      const oscilador = contexto.createOscillator();
      oscilador.type = "sine";
      oscilador.frequency.value = escalaCristal[Math.floor(Math.random() * escalaCristal.length)];

      // Envelope: ataque rápido e desaparece em 3 segundos
      const volumeNota = contexto.createGain();
      volumeNota.gain.setValueAtTime(0, agora);
      volumeNota.gain.linearRampToValueAtTime(0.25, agora + 0.02);
      volumeNota.gain.exponentialRampToValueAtTime(0.0001, agora + 3);

      oscilador.connect(volumeNota);
      volumeNota.connect(eco);
      volumeNota.connect(volumeGeral);
      oscilador.start(agora);
      oscilador.stop(agora + 3.1);
    }

    setTimeout(tocarCristal, 2500 + Math.random() * 4500);
  }

  tocarCristal();
  return { contexto, volumeGeral };
}

botaoSom.addEventListener("click", async () => {
  if (!ambiente) {
    ambiente = criarAmbiente();
  }

  somLigado = !somLigado;
  const { contexto, volumeGeral } = ambiente;

  if (somLigado) {
    await contexto.resume();
  }

  // Fade de 1,5 segundo para não assustar ninguém
  const agora = contexto.currentTime;
  volumeGeral.gain.cancelScheduledValues(agora);
  volumeGeral.gain.setValueAtTime(volumeGeral.gain.value, agora);
  volumeGeral.gain.linearRampToValueAtTime(somLigado ? VOLUME : 0, agora + 1.5);

  // Desligado: pausa o áudio depois do fade (economiza processamento)
  if (!somLigado) {
    setTimeout(() => {
      if (!somLigado) contexto.suspend();
    }, 1600);
  }

  botaoSom.setAttribute("aria-pressed", String(somLigado));
  textoBotaoSom.textContent = somLigado ? "Som ligado" : "Ativar som";
});
