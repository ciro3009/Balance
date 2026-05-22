// ============================================
// GESTIONE FINANZE PERSONALI - Script Principale
// ============================================

// ============================================
// CONFIGURAZIONE E STATO
// ============================================

const app = {
    categorie: [],
    transazioni: [],
    storageKeys: {
        categorie: 'finanze_categorie',
        transazioni: 'finanze_transazioni'
    }
};

// ============================================
// ELEMENTI DEL DOM - SCHERMATE
// ============================================

const homeScreen = document.getElementById('homeScreen');
const addScreen = document.getElementById('addScreen');
const viewScreen = document.getElementById('viewScreen');

// ============================================
// ELEMENTI DEL DOM - FORM AGGIUNGI
// ============================================

const formTransazione = document.getElementById('formTransazione');
const inputNuovaCategoria = document.getElementById('nuovaCategoria');
const btnAggiungiCategoria = document.getElementById('btnAggiungiCategoria');
const categorieList = document.getElementById('categorieList');
const tipoTransazioneInput = document.getElementById('tipoTransazione');
const selectCategoria = document.getElementById('categoria');
const inputImporto = document.getElementById('importo');
const inputDescrizione = document.getElementById('descrizione');

// ============================================
// ELEMENTI DEL DOM - VIEW
// ============================================

const bilancioTotale = document.getElementById('bilancioTotale');
const totaleEntrate = document.getElementById('totaleEntrate');
const totaleUscite = document.getElementById('totaleUscite');
const cronologiaContainer = document.getElementById('cronologia');
const graficoEntrate = document.getElementById('graficoEntrate');
const graficoUscite = document.getElementById('graficoUscite');
const legendaEntrate = document.getElementById('legendaEntrate');
const legendaUscite = document.getElementById('legendaUscite');
const graficoEntrateVuoto = document.getElementById('graficoEntrateVuoto');
const graficoUsciteVuoto = document.getElementById('graficoUsciteVuoto');

// ============================================
// BOTTONI NAVIGAZIONE
// ============================================

const btnBackFromAdd = document.getElementById('btnBackFromAdd');
const btnBackFromView = document.getElementById('btnBackFromView');
const btnPulisciCronologia = document.getElementById('btnPulisciCronologia');

// Bottoni dalla Home (Card)
const btnAggiungiFromHome = document.getElementById('btnAggiungiFromHome');
const btnVisualizzaFromHome = document.getElementById('btnVisualizzaFromHome');

// Preview nella Home
const transazioniPreview = document.getElementById('transazioniPreview');
const bilancioHome = document.getElementById('bilancioHome');
const entrateHome = document.getElementById('entrateHome');
const usciteHome = document.getElementById('usciteHome');

// ============================================
// INIZIALIZZAZIONE
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    caricaCategorie();
    caricaTransazioni();
    aggiornaCategorieUI();
    aggiornaSelectorCategoria();
    aggiornaiRiepilogo();
    aggiornaiRiepilogoHome();
    aggiornaTrasazioniPreview();
    aggiornaCronologia();
    aggiornaGrafici();
    setupEventListeners();
});

// ============================================
// IMPORTI (precisione centesimi)
// ============================================

function parseImporto(valore) {
    const normalizzato = String(valore).trim().replace(/\s/g, '').replace(',', '.');
    if (!normalizzato || !/^\d+(\.\d{0,2})?$/.test(normalizzato)) {
        return NaN;
    }
    const centesimi = Math.round(parseFloat(normalizzato) * 100);
    return centesimi / 100;
}

function formatEuro(importo) {
    const centesimi = Math.round(importo * 100);
    return (centesimi / 100).toFixed(2);
}

function sommaImporti(transazioni) {
    const centesimi = transazioni.reduce((sum, t) => sum + Math.round(t.importo * 100), 0);
    return centesimi / 100;
}

function normalizzaTransazioni() {
    app.transazioni = app.transazioni.map(t => ({
        ...t,
        importo: Math.round(t.importo * 100) / 100
    }));
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Navigazione Schermate
    btnAggiungiFromHome.addEventListener('click', () => mostraSchermata('add'));
    btnVisualizzaFromHome.addEventListener('click', () => mostraSchermata('view'));
    btnBackFromAdd.addEventListener('click', () => mostraSchermata('home'));
    btnBackFromView.addEventListener('click', () => mostraSchermata('home'));

    // Form Transazione
    formTransazione.addEventListener('submit', (e) => {
        e.preventDefault();
        aggiungiTransazione();
    });

    // Categorie
    btnAggiungiCategoria.addEventListener('click', (e) => {
        e.preventDefault();
        aggiungiCategoria();
    });

    inputNuovaCategoria.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            aggiungiCategoria();
        }
    });

    // Tipo Transazione
    document.querySelectorAll('.tipo-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.tipo-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            tipoTransazioneInput.value = btn.dataset.tipo;
        });
    });

    // Cronologia
    btnPulisciCronologia.addEventListener('click', () => {
        if (confirm('Sei sicuro di voler eliminare tutte le transazioni?')) {
            app.transazioni = [];
            salvaTransazioni();
            aggiornaVistaDati();
        }
    });
}

// ============================================
// GESTIONE SCHERMATE
// ============================================

function mostraSchermata(schermata) {
    // Nascondi tutte
    homeScreen.classList.remove('active');
    addScreen.classList.remove('active');
    viewScreen.classList.remove('active');

    // Mostra quella selezionata
    switch(schermata) {
        case 'home':
            homeScreen.classList.add('active');
            break;
        case 'add':
            addScreen.classList.add('active');
            formTransazione.reset();
            tipoTransazioneInput.value = 'entrata';
            document.querySelectorAll('.tipo-btn').forEach(btn => {
                btn.classList.remove('active');
                if (btn.dataset.tipo === 'entrata') btn.classList.add('active');
            });
            inputNuovaCategoria.focus();
            break;
        case 'view':
            viewScreen.classList.add('active');
            aggiornaVistaDati();
            break;
    }
}

// ============================================
// GESTIONE CATEGORIE
// ============================================

function aggiungiCategoria() {
    const nomeCategoria = inputNuovaCategoria.value.trim();

    if (!nomeCategoria) {
        alert('Inserisci un nome per la categoria!');
        inputNuovaCategoria.focus();
        return;
    }

    if (nomeCategoria.length > 30) {
        alert('Massimo 30 caratteri!');
        return;
    }

    if (app.categorie.includes(nomeCategoria)) {
        alert('Questa categoria esiste già!');
        inputNuovaCategoria.focus();
        return;
    }

    app.categorie.push(nomeCategoria);
    salvaCategorie();
    aggiornaCategorieUI();
    aggiornaSelectorCategoria();
    inputNuovaCategoria.value = '';
    inputNuovaCategoria.focus();
}

function rimuoviCategoria(nomeCategoria) {
    app.categorie = app.categorie.filter(cat => cat !== nomeCategoria);
    salvaCategorie();
    aggiornaCategorieUI();
    aggiornaSelectorCategoria();
}

function aggiornaCategorieUI() {
    categorieList.innerHTML = '';

    if (app.categorie.length === 0) {
        return;
    }

    app.categorie.forEach(categoria => {
        const badge = document.createElement('div');
        badge.className = 'categoria-badge';
        badge.innerHTML = `
            ${categoria}
            <button type="button" class="btn-remove" data-categoria="${categoria}">✕</button>
        `;

        badge.querySelector('.btn-remove').addEventListener('click', (e) => {
            e.preventDefault();
            rimuoviCategoria(categoria);
        });

        categorieList.appendChild(badge);
    });
}

function aggiornaSelectorCategoria() {
    selectCategoria.innerHTML = '<option value="">Seleziona una categoria</option>';

    app.categorie.forEach(categoria => {
        const option = document.createElement('option');
        option.value = categoria;
        option.textContent = categoria;
        selectCategoria.appendChild(option);
    });
}

// ============================================
// GESTIONE TRANSAZIONI
// ============================================

function aggiungiTransazione() {
    const tipo = tipoTransazioneInput.value;
    const categoria = selectCategoria.value;
    const importo = parseImporto(inputImporto.value);
    const descrizione = inputDescrizione.value.trim();

    if (!tipo) {
        alert('Seleziona il tipo di transazione!');
        return;
    }

    if (!categoria) {
        alert('Seleziona una categoria!');
        return;
    }

    if (Number.isNaN(importo) || importo <= 0) {
        alert('Inserisci un importo valido (es. 1000 o 25,50)!');
        inputImporto.focus();
        return;
    }

    const transazione = {
        id: Date.now(),
        tipo: tipo,
        categoria: categoria,
        importo: importo,
        descrizione: descrizione || 'Senza descrizione',
        data: new Date().toLocaleString('it-IT')
    };

    app.transazioni.push(transazione);
    salvaTransazioni();
    aggiornaVistaDati();
    aggiornaiRiepilogoHome();
    aggiornaTrasazioniPreview();

    formTransazione.reset();
    tipoTransazioneInput.value = 'entrata';
    document.querySelectorAll('.tipo-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tipo === 'entrata') btn.classList.add('active');
    });

    // Feedback visivo
    alert('✅ Transazione aggiunta con successo!');
    selectCategoria.focus();
}

function rimuoviTransazione(id) {
    app.transazioni = app.transazioni.filter(t => t.id !== id);
    salvaTransazioni();
    aggiornaVistaDati();
    aggiornaiRiepilogoHome();
    aggiornaTrasazioniPreview();
}

function aggiornaVistaDati() {
    aggiornaiRiepilogo();
    aggiornaCronologia();
    aggiornaGrafici();
}

// ============================================
// AGGIORNAMENTO CRONOLOGIA
// ============================================

function aggiornaCronologia() {
    cronologiaContainer.innerHTML = '';

    if (app.transazioni.length === 0) {
        cronologiaContainer.innerHTML = '<p class="messaggio-vuoto">Nessuna transazione ancora</p>';
        return;
    }

    const transazioniOrdinate = [...app.transazioni].reverse();

    transazioniOrdinate.forEach(transazione => {
        const item = document.createElement('div');
        item.className = `transazione-item ${transazione.tipo}`;

        const simbolo = transazione.tipo === 'entrata' ? '+' : '−';
        const importoFormattato = `${simbolo} € ${formatEuro(transazione.importo)}`;

        item.innerHTML = `
            <div class="transazione-info">
                <div class="transazione-categoria">${transazione.categoria}</div>
                <div class="transazione-descrizione">${transazione.descrizione} • ${transazione.data}</div>
            </div>
            <div class="transazione-importo ${transazione.tipo}">${importoFormattato}</div>
            <button type="button" class="btn-elimina-transazione" data-id="${transazione.id}">🗑️</button>
        `;

        item.querySelector('.btn-elimina-transazione').addEventListener('click', (e) => {
            e.preventDefault();
            rimuoviTransazione(transazione.id);
        });

        cronologiaContainer.appendChild(item);
    });
}

// ============================================
// AGGIORNAMENTO RIEPILOGO
// ============================================

function aggiornaiRiepilogo() {
    const totaleEntrateVal = sommaImporti(app.transazioni.filter(t => t.tipo === 'entrata'));
    const totaleUsciteVal = sommaImporti(app.transazioni.filter(t => t.tipo === 'uscita'));
    const bilancioVal = Math.round((totaleEntrateVal - totaleUsciteVal) * 100) / 100;

    bilancioTotale.textContent = `€ ${formatEuro(bilancioVal)}`;
    totaleEntrate.textContent = `€ ${formatEuro(totaleEntrateVal)}`;
    totaleUscite.textContent = `€ ${formatEuro(totaleUsciteVal)}`;
}

// ============================================
// AGGIORNAMENTO RIEPILOGO HOME
// ============================================

function aggiornaiRiepilogoHome() {
    const totaleEntrateVal = sommaImporti(app.transazioni.filter(t => t.tipo === 'entrata'));
    const totaleUsciteVal = sommaImporti(app.transazioni.filter(t => t.tipo === 'uscita'));
    const bilancioVal = Math.round((totaleEntrateVal - totaleUsciteVal) * 100) / 100;

    bilancioHome.textContent = `€ ${formatEuro(bilancioVal)}`;
    entrateHome.textContent = `€ ${formatEuro(totaleEntrateVal)}`;
    usciteHome.textContent = `€ ${formatEuro(totaleUsciteVal)}`;
}

// ============================================
// GRAFICI PER CATEGORIA
// ============================================

const COLORI_ENTRATE = ['#34c759', '#30d158', '#63e6be', '#0a84ff', '#5ac8fa', '#64d2ff', '#bf5af2', '#af52de'];
const COLORI_USCITE = ['#ff3b30', '#ff6961', '#ff9500', '#ffcc00', '#ff6482', '#ff375f', '#ac8e68', '#8e8e93'];

function importiPerCategoria(tipo) {
    const mappa = {};
    app.transazioni
        .filter(t => t.tipo === tipo)
        .forEach(t => {
            mappa[t.categoria] = (mappa[t.categoria] || 0) + Math.round(t.importo * 100);
        });

    return Object.entries(mappa)
        .map(([categoria, centesimi]) => ({
            categoria,
            importo: centesimi / 100
        }))
        .sort((a, b) => b.importo - a.importo);
}

function arcoTorta(cx, cy, r, angoloInizio, angoloFine) {
    const x1 = cx + r * Math.cos(angoloInizio);
    const y1 = cy + r * Math.sin(angoloInizio);
    const x2 = cx + r * Math.cos(angoloFine);
    const y2 = cy + r * Math.sin(angoloFine);
    const grande = angoloFine - angoloInizio > Math.PI ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${grande} 1 ${x2} ${y2} Z`;
}

function disegnaGraficoTorta(svgEl, legendaEl, vuotoEl, dati, colori) {
    svgEl.innerHTML = '';
    legendaEl.innerHTML = '';

    if (dati.length === 0) {
        svgEl.parentElement.hidden = true;
        legendaEl.hidden = true;
        vuotoEl.hidden = false;
        return;
    }

    svgEl.parentElement.hidden = false;
    legendaEl.hidden = false;
    vuotoEl.hidden = true;

    const cx = 100;
    const cy = 100;
    const r = 90;
    const totaleCentesimi = dati.reduce((sum, d) => sum + Math.round(d.importo * 100), 0);
    let angolo = -Math.PI / 2;

    dati.forEach((voce, i) => {
        const frazione = Math.round(voce.importo * 100) / totaleCentesimi;
        const angoloFine = angolo + frazione * 2 * Math.PI;
        const colore = colori[i % colori.length];

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', arcoTorta(cx, cy, r, angolo, angoloFine === angolo ? angolo + 0.0001 : angoloFine));
        path.setAttribute('fill', colore);
        path.setAttribute('stroke', '#ffffff');
        path.setAttribute('stroke-width', '2');
        svgEl.appendChild(path);

        const percentuale = totaleCentesimi > 0
            ? Math.round((Math.round(voce.importo * 100) / totaleCentesimi) * 100)
            : 0;

        const item = document.createElement('div');
        item.className = 'legenda-item';
        item.innerHTML = `
            <span class="legenda-colore" style="background:${colore}"></span>
            <span class="legenda-testo">
                <strong>${voce.categoria}</strong>
                <span>€ ${formatEuro(voce.importo)} · ${percentuale}%</span>
            </span>
        `;
        legendaEl.appendChild(item);

        angolo = angoloFine;
    });

    const buco = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    buco.setAttribute('cx', String(cx));
    buco.setAttribute('cy', String(cy));
    buco.setAttribute('r', '48');
    buco.setAttribute('fill', '#ffffff');
    svgEl.appendChild(buco);

    const totale = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    totale.setAttribute('x', String(cx));
    totale.setAttribute('y', String(cy - 4));
    totale.setAttribute('text-anchor', 'middle');
    totale.setAttribute('class', 'grafico-totale-label');
    totale.textContent = 'Totale';
    svgEl.appendChild(totale);

    const importoTot = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    importoTot.setAttribute('x', String(cx));
    importoTot.setAttribute('y', String(cy + 14));
    importoTot.setAttribute('text-anchor', 'middle');
    importoTot.setAttribute('class', 'grafico-totale-valore');
    importoTot.textContent = `€${formatEuro(totaleCentesimi / 100)}`;
    svgEl.appendChild(importoTot);
}

function aggiornaGrafici() {
    disegnaGraficoTorta(
        graficoEntrate,
        legendaEntrate,
        graficoEntrateVuoto,
        importiPerCategoria('entrata'),
        COLORI_ENTRATE
    );
    disegnaGraficoTorta(
        graficoUscite,
        legendaUscite,
        graficoUsciteVuoto,
        importiPerCategoria('uscita'),
        COLORI_USCITE
    );
}

// ============================================
// AGGIORNAMENTO TRANSAZIONI PREVIEW (HOME)
// ============================================

function aggiornaTrasazioniPreview() {
    transazioniPreview.innerHTML = '';

    if (app.transazioni.length === 0) {
        transazioniPreview.innerHTML = '<p class="empty-state">Nessuna transazione ancora</p>';
        return;
    }

    // Prendi le ultime 3 transazioni
    const ultime3 = [...app.transazioni].reverse().slice(0, 3);

    ultime3.forEach(transazione => {
        const item = document.createElement('div');
        item.className = `transazione-preview-item ${transazione.tipo}`;

        const simbolo = transazione.tipo === 'entrata' ? '+' : '−';
        const importoFormattato = `${simbolo} € ${formatEuro(transazione.importo)}`;

        item.innerHTML = `
            <div class="transazione-preview-info">
                <div class="transazione-preview-categoria">${transazione.categoria}</div>
                <div class="transazione-preview-descrizione">${transazione.descrizione}</div>
            </div>
            <div class="transazione-preview-importo ${transazione.tipo}">${importoFormattato}</div>
        `;

        transazioniPreview.appendChild(item);
    });
}

// ============================================
// LOCALSTORAGE
// ============================================

function salvaCategorie() {
    localStorage.setItem(app.storageKeys.categorie, JSON.stringify(app.categorie));
}

function caricaCategorie() {
    const datiSalvati = localStorage.getItem(app.storageKeys.categorie);
    if (datiSalvati) {
        app.categorie = JSON.parse(datiSalvati);
    }
}

function salvaTransazioni() {
    localStorage.setItem(app.storageKeys.transazioni, JSON.stringify(app.transazioni));
}

function caricaTransazioni() {
    const datiSalvati = localStorage.getItem(app.storageKeys.transazioni);
    if (datiSalvati) {
        app.transazioni = JSON.parse(datiSalvati);
        normalizzaTransazioni();
    }
}