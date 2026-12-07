// ============================================================
// 1. Variabili generali
// ============================================================
let piante = [];            // qui finiranno i dati di piante.json
let stanzaScelta = "Tutte"; // filtro attivo
let soloFreddo = false;     // filtro "resiste al freddo"

const elenco   = document.getElementById("elenco");
const filtri   = document.getElementById("filtri");
const ricerca  = document.getElementById("ricerca");
const scheda   = document.getElementById("scheda");
const conteggio = document.getElementById("conteggio");

// ============================================================
// 2. Caricamento dei dati
// ============================================================
async function carica() {
  try {
    const risposta = await fetch("piante.json");
    if (!risposta.ok) throw new Error("File non trovato");
    piante = await risposta.json();
  } catch (errore) {
    elenco.innerHTML = `<p class="vuoto">Non riesco a leggere piante.json.
      Se hai aperto index.html con doppio clic, usa invece Live Server (vedi LEGGIMI.md).</p>`;
    return;
  }
  conteggio.textContent = `${piante.length} piante in casa`;
  disegnaFiltri();
  disegnaElenco();
}

// ============================================================
// 3. Funzioni di utilità
// ============================================================
function giorniFa(dataTesto) {
  const giorno = 24 * 60 * 60 * 1000;
  const differenza = Date.now() - new Date(dataTesto).getTime();
  return Math.floor(differenza / giorno);
}

function frase(dataTesto) {
  if (!dataTesto) return "";   // <-- nuova riga: niente data, niente frase
  const g = giorniFa(dataTesto);
  if (g <= 0) return "annaffiata oggi";
  if (g === 1) return "annaffiata ieri";
  return `annaffiata ${g} giorni fa`;
}

function dataLeggibile(dataTesto) {
  return new Date(dataTesto).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
}

// Se una foto non si carica, la nascondiamo: resta lo sfondo verde con la fogliolina
function gestisciFotoMancanti(contenitore) {
  contenitore.querySelectorAll("img").forEach(img => {
    img.addEventListener("error", () => img.classList.add("mancante"));
  });
}

function taleeHtml(p) {
  if (!p.talee || p.talee.length === 0) return "";
  return `
    <h3>Talee di ${p.nome} (${p.talee.length})</h3>
    <ul class="talee">
      ${p.talee.map(t => `
        <li class="talea">
          <div class="foto"><img src="${t.foto}" alt="${t.nome} di ${p.nome}" loading="lazy"></div>
          <div class="talea-testo">
            <strong>${t.nome}</strong>
            ${t.data ? `<time datetime="${t.data}">${dataLeggibile(t.data)}</time>` : ""}
            <p>${t.descrizione}</p>
          </div>
        </li>`).join("")}
    </ul>`;
}

function consigliHtml(p) {
  if (!p.consigli || p.consigli.length === 0) return "";
  return `
    <h3>Consigli</h3>
    <ul class="consigli">${p.consigli.map(c => `<li>${c}</li>`).join("")}</ul>`;
}

function diarioHtml(p) {
  if (!p.diario || p.diario.length === 0) return "";
  return `
    <h3>Diario</h3>
    <ul class="diario">
      ${[...p.diario].reverse().map(voce => `
        <li>
          <time datetime="${voce.data}">${dataLeggibile(voce.data)}</time>
          <div>${voce.nota}</div>
          ${voce.foto ? `<div class="foto"><img src="${voce.foto}" alt="${p.nome}, ${dataLeggibile(voce.data)}" loading="lazy"></div>` : ""}
        </li>`).join("")}
    </ul>`;
}

function curaHtml(p) {
  if (!p.cura) return "";
  const voci = [
    ["☀️ Luce", p.cura.luce],
    ["💧 Acqua", p.cura.acqua],
    ["🌱 Concime", p.cura.concime],
    ["🪴 Rinvaso", p.cura.rinvaso],
    ["🌡️ Temperatura", p.cura.temperatura]
  ].filter(voce => voce[1]);   // tiene solo le voci compilate
  if (voci.length === 0) return "";
  return `
    <h3>Cura</h3>
    <dl class="cura">
      ${voci.map(([nome, valore]) => `<dt>${nome}</dt><dd>${valore}</dd>`).join("")}
    </dl>`;
}

// ============================================================
// 4. Filtri per stanza
// ============================================================
function disegnaFiltri() {
  // Prende le stanze una sola volta ciascuna: Set elimina i doppioni
  const stanze = ["Tutte", ...new Set(piante.map(p => p.stanza))];
  filtri.innerHTML = "";
  stanze.forEach(stanza => {
    const bottone = document.createElement("button");
    bottone.textContent = stanza;
    bottone.setAttribute("aria-pressed", stanza === stanzaScelta);
    bottone.addEventListener("click", () => {
      stanzaScelta = stanza;
      if (stanza === "Tutte") soloFreddo = false;
      disegnaFiltri();
      disegnaElenco();
    });
    filtri.appendChild(bottone);
  });

    // Bottone in più: si accende e si spegne
  const bottoneFreddo = document.createElement("button");
  bottoneFreddo.textContent = "Resiste al freddo";
  bottoneFreddo.setAttribute("aria-pressed", soloFreddo);
  bottoneFreddo.addEventListener("click", () => {
    soloFreddo = !soloFreddo;
    disegnaFiltri();
    disegnaElenco();
  });
  filtri.appendChild(bottoneFreddo);
}

// ============================================================
// 5. Elenco di schede
// ============================================================
function disegnaElenco() {
  const testo = ricerca.value.trim().toLowerCase();

  const visibili = piante.filter(p => {
    const stanzaOk = stanzaScelta === "Tutte" || p.stanza === stanzaScelta;
    const testoOk = (p.nome + " " + p.scientifico).toLowerCase().includes(testo);
        const freddoOk = !soloFreddo || p.resiste_freddo;
    return stanzaOk && testoOk && freddoOk;
  });

  if (visibili.length === 0) {
    elenco.innerHTML = `<p class="vuoto">Nessuna pianta trovata.</p>`;
    return;
  }

  elenco.innerHTML = visibili.map(p => `
    <button class="card" data-id="${p.id}">
      <div class="foto"><img src="${p.copertina}" alt="${p.nome}" loading="lazy"></div>
      <div class="card-testo">
        <h2 class="card-nome">${p.nome}</h2>
        <div class="card-scientifico">${p.scientifico}</div>
        <div class="card-info">${p.stanza}${p.ultima_annaffiatura ? ` · <span class="sete">${frase(p.ultima_annaffiatura)}</span>` : ""}</div>
      </div>
    </button>
  `).join("");

  gestisciFotoMancanti(elenco);

  // Ogni scheda, se cliccata, apre il dettaglio
  elenco.querySelectorAll(".card").forEach(card => {
    card.addEventListener("click", () => apriScheda(card.dataset.id));
  });
}

ricerca.addEventListener("input", disegnaElenco);

// ============================================================
// 6. Finestra di dettaglio
// ============================================================
function apriScheda(id) {
  const p = piante.find(x => x.id === id);

  scheda.innerHTML = `
    <button class="chiudi" id="chiudi">Chiudi</button>
    <div class="foto dettaglio-foto"><img src="${p.copertina}" alt="${p.nome}"></div>

    <div class="dettaglio-corpo">
      <h2>${p.nome}</h2>
      <div class="card-scientifico">${p.scientifico}</div>
      <p>${p.descrizione}</p>

${taleeHtml(p)}

${curaHtml(p)}

${consigliHtml(p)}

${diarioHtml(p)}
      </ul>
    </div>
  `;

  gestisciFotoMancanti(scheda);
  document.getElementById("chiudi").addEventListener("click", () => scheda.close());
  scheda.showModal();
  scheda.scrollTop = 0;
}

// Cliccando fuori dalla finestra (sullo sfondo scuro) si chiude
scheda.addEventListener("click", evento => {
  if (evento.target === scheda) scheda.close();
});

// ============================================================
// 7. Si parte
// ============================================================
carica();
