# Osservatorio rischi AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** pubblicare su GitHub una raccolta bilingue di voci verificate sui rischi dell'AI, con un sito statico per consultarla e due attività quotidiane che la alimentano.

**Architecture:** una scheda JSON per voce in `data/entries/`; uno script Node valida le schede e genera `dist/` con sito e `entries.json`; GitHub Actions esegue test e pubblicazione su Pages.

**Tech Stack:** Node 20 (solo moduli integrati, `node:test`), HTML/CSS/JavaScript senza framework, GitHub Actions, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-26-osservatorio-ai-design.md`

## Global Constraints

- Nessuna dipendenza npm; nessuna risorsa esterna caricata dal sito.
- `summary.it` e `summary.en` obbligatorie; il titolo dei lavori resta quello originale.
- Solo voci che superano il criterio di verifica. Quelle escluse non compaiono in nessun file o commit.
- Nessun campo inventato: se manca, si omette quando è facoltativo, altrimenti la voce non entra.
- Codici tema: `mitigation`, `deception`, `incident`, `misuse`, `ethics`, `training`.
- Script di importazione e dati grezzi restano fuori dal repository, nella cartella temporanea della sessione.

## Review Focus

1. Testo di una scheda con `<`, `&` o virgolette: si vede come testo, non diventa HTML (Task 3).
2. Indirizzo condiviso con lingua o filtro inesistente: il sito ignora il valore e mostra l'elenco (Task 3).
3. Ricerca con accenti o maiuscole ("società", "SOCIETA"): trova le stesse voci (Task 3).
4. Nessun risultato: messaggio nella lingua attiva e comando per azzerare i filtri (Task 3).
5. Due attività che aggiungono la stessa fonte: il controllo blocca il duplicato (Task 1).

---

### Task 1: Validazione delle schede

**Files:** Create `package.json`, `scripts/validate.mjs`, `.gitignore`, `LICENSE`, `LICENSE-CONTENT`; Test `tests/validate.test.mjs`

**Interfaces:** Produces `validateEntry(entry: object): string[]` (errori, vuoto se valida), `validateAll(entries: object[]): string[]`, `loadEntries(dir: string): Promise<object[]>`. Comandi `npm test`, `npm run validate`.

- [ ] Scrivere i test: scheda completa → `[]`; senza `summary.en` → errore che contiene `summary.en`; `url` http → errore; tema `foo` → errore; campo sconosciuto → errore; `published: "2026-02-30"` → errore; `score: 16` → errore; due lavori con lo stesso `arxiv` o `url` → errore con entrambi gli `id`; due incidenti con lo stesso `url` → `[]`.
- [ ] `npm test`: fallisce perché `validate.mjs` manca.
- [ ] Implementare le tre funzioni secondo la tabella "Scheda" della spec.
- [ ] `npm test`: tutto passa. Commit.

### Task 2: Importazione dello storico

**Files:** Create `data/entries/2026/12/*.json`

**Interfaces:** Consumes `validateAll`, `loadEntries`. Produces 169 schede: 132 lavori e 37 incidenti.

- [ ] Leggere per intero i rapporti dal 7 al 25 dicembre e scaricare il blocco finale ancora mancante di quello del 25.
- [ ] Ricontrollare ogni ammissione sul testo del rapporto; se una condizione del criterio manca, escludere la voce e aggiornare i conteggi nella spec.
- [ ] Assegnare i temi. `training` va anche alle voci esistenti su reward hacking, avvelenamento dei dati e addestramento RL.
- [ ] Scrivere sintesi e limiti in italiano e in inglese. L'inglese riporta gli stessi numeri e le stesse cautele.
- [ ] Unire le due righe su EIM1 in una sola scheda, basata sul rapporto completo del 23 dicembre.
- [ ] `npm run validate`: 169 schede, 0 errori. Uno script temporaneo confronta le cifre tra `summary.it` e `summary.en`: nessuna differenza non spiegata.
- [ ] Aprire i link di un campione di 15 schede e confrontarli con la sintesi. Commit.

### Task 3: Sito bilingue

**Files:** Create `site/index.html`, `site/style.css`, `site/app.js`, `site/lib.js`, `site/i18n.js`, `scripts/build.mjs`; Test `tests/lib.test.mjs`, `tests/i18n.test.mjs`, `tests/build.test.mjs`

**Interfaces:** Consumes `loadEntries`, `validateAll`. Produces `normalize(s: string): string`, `filterEntries(entries, state): object[]`, `parseState(hash: string): State`, `formatState(state: State): string`, con `State = {lang: 'it'|'en'|null, q: string, theme: string, kind: string, source: string, period: string}`; dizionari `it` ed `en`; `npm run build` → `dist/`.

- [ ] Scrivere i test: `normalize("Società")` uguale a `normalize("SOCIETA")`; `filterEntries` per tema, tipo, fonte, periodo e testo, ordinate per `published` decrescente; `parseState("#lang=xx&theme=foo")` → `lang` null e `theme` vuoto; `parseState(formatState(s))` uguale a `s`; `it` ed `en` con le stesse chiavi; il build fallisce se una scheda non è valida.
- [ ] `npm test`: i nuovi test falliscono.
- [ ] Caricare la skill `frontend-design` e realizzare la pagina descritta nella spec. Inserire i testi delle schede solo con `textContent`.
- [ ] `npm test`: tutto passa.
- [ ] Provare nel browser: IT ed EN, chiaro e scuro, 375 px e desktop, tastiera, nessun risultato, link condiviso con filtri, scheda di prova con `<b>&"`. Commit.

### Task 4: Repository e pubblicazione

**Files:** Create `README.md` (IT e EN), `METHOD.md` (IT e EN), `.github/workflows/pages.yml`, `.github/ISSUE_TEMPLATE/correction.yml`

- [ ] Workflow: su push a `main` esegue `npm test`, `npm run validate`, `npm run build` e pubblica `dist/`; sulle pull request solo i controlli.
- [ ] Prima del push cercare in file e cronologia email, percorsi locali e titoli delle voci escluse: nessun risultato.
- [ ] Creare il repository pubblico `neroTux-stack/osservatorio-rischi-ai`, fare push, attivare Pages con sorgente GitHub Actions.
- [ ] Aprire l'indirizzo pubblico: 169 voci, entrambe le lingue, nessun errore in console.

### Task 5: Attività quotidiane

**Files:** Create `docs/CONTRIBUTING-ENTRIES.md` (regole della scheda per chi aggiunge voci, attività comprese)

- [ ] Prova una tantum: un'attività cloud aggiunge una scheda di prova su un ramo separato. Se non riesce, usare l'importazione dal PC prevista dalla spec.
- [ ] Salvare una copia del prompt attuale, poi aggiungere all'attività delle 07:42 la scrittura delle schede. Il resto del prompt non cambia.
- [ ] Creare la seconda attività, `ethics` e `training`, alle 08:42 Europe/Rome, con le stesse regole su fonti e marcature.
- [ ] Eseguire una volta entrambe e controllare schede, controlli automatici e sito aggiornato.
