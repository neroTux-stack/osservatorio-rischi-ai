# Osservatorio rischi AI: documento di progetto

Data: 26 dicembre 2026. Stato: approvato.

## Scopo

Rendere consultabile e condivisibile la raccolta quotidiana su misalignment, uso malevolo, mitigazione e incidenti, estesa a etica e società e ai rischi delle tecniche di addestramento. I lettori comprendono persone che leggono solo l'inglese.

## Obiettivi

- Raccolta ordinata in un repository GitHub pubblico, una scheda per voce.
- Sito minimale e moderno, con ricerca e filtri, adatto al telefono, chiaro e scuro.
- Interfaccia **e contenuti** in italiano e in inglese.
- Nel repository entrano solo voci verificate.
- Due filoni nuovi, raccolti ogni giorno.

## Fuori dallo scopo

Commenti, account, server, database, notifiche, statistiche sui visitatori.

## Cosa lo farebbe fallire

- Pubblicare come fatto un'accusa non verificata contro un'azienda o una persona.
- Una versione inglese parziale, o che dice cose diverse da quella italiana.
- Date, fonti o identificativi inventati per riempire un campo.

## Approcci valutati

1. **Schede JSON nel repository + sito statico su GitHub Pages (scelto).** Nessun costo né server; ogni modifica resta nello storico. Limite: il repository deve essere pubblico.
2. Sito su Vercel con repository privato. Più flessibile, ma aggiunge un servizio e i dati restano poco accessibili ad altri.
3. Condividere il documento Claude Docs attuale. Nessun lavoro, ma niente filtri, niente inglese e le voci non verificate restano mescolate alle altre.

## Criterio di verifica

Una voce entra solo se **tutte** le condizioni sono vere:

1. la fonte primaria è stata aperta e letta, almeno nella parte che sostiene la sintesi;
2. titolo e link sono quelli originali;
3. il ruolo dell'AI è sostenuto dalla fonte, non solo ipotizzato;
4. la fonte non si contraddice sui dati riportati.

Non contano come mancata verifica: una data fuori dalla finestra di 26 ore, o la lettura del solo abstract (la scheda lo dichiara e la sintesi si limita a quello).

"Verificata" significa che la fonte dice davvero ciò che la scheda riporta, non che qualcuno l'abbia confermato in modo indipendente. Ogni scheda mostra quindi la **natura della fonte**: ricerca, dichiarazione del produttore, valutazione di terzi, dati di un fornitore di sicurezza, atto pubblico.

Applicato allo storico (7–25 dicembre 2026), dopo aver aperto le fonti originali che mancavano:

| | Totale | Ammesse | Escluse |
|---|---|---|---|
| Ricerche, report, system card | 135 | 130 | 5 |
| Incidenti | 47 | 40 righe: 37 incidenti (due righe sul caso EIM-1 unite) e 2 report | 7 |

Le voci escluse restano solo nel documento Claude Docs. Non compaiono nel repository, né nella sua cronologia, né nei documenti di progetto.

## Temi

| Codice | Italiano | Inglese |
|---|---|---|
| `mitigation` | Mitigazione e controllo | Mitigation and control |
| `deception` | Comportamenti ingannevoli | Deceptive behaviour |
| `incident` | Incidenti | Incidents |
| `misuse` | Uso malevolo | Malicious use |
| `ethics` | Etica e società | Ethics and society |
| `training` | Rischi di addestramento | Training risks |

Una voce può avere più temi. Sottotemi di `ethics`: lavoro, discriminazione, privacy, minori e persone vulnerabili, disinformazione, diritto d'autore, ambiente, concentrazione di potere. Sottotemi di `training`: reward hacking, distillazione, dati sintetici, avvelenamento dei dati, fine-tuning che indebolisce le protezioni, sicurezza della chain of thought durante l'addestramento.

## Scheda

Un file `data/entries/AAAA/MM/<id>.json`:

| Campo | Regola |
|---|---|
| `id` | `AAAA-MM-GG-slug`, stabile, unico |
| `kind` | `paper`, `report`, `system-card`, `blog`, `incident` |
| `themes` | almeno uno dei codici sopra |
| `subthemes` | facoltativo |
| `title` | originale; per gli incidenti `{it, en}` |
| `authors` | testo, come nella fonte; facoltativo |
| `published` | `AAAA-MM-GG` |
| `published_basis` | `source`, `submitted`, `estimated` |
| `event_date` | `{it, en}` testo; solo incidenti |
| `added` | `AAAA-MM-GG` |
| `summary` | `{it, en}`, entrambe obbligatorie, 2–4 frasi, parole nostre |
| `limits` | `{it, en}`, facoltativo: limiti e quota letta |
| `source_type` | `research`, `developer`, `third-party`, `vendor`, `public-record` |
| `url` | https, fonte primaria |
| `arxiv` | `AAMM.NNNNN`, facoltativo |
| `score` | 0–15, solo se era una Top 3 |

Un controllo automatico rifiuta le schede incomplete, senza una delle due lingue, con link non https, con `arxiv` o `url` duplicati tra voci non incidente, o con campi sconosciuti.

## Sito

- Pagina unica: titolo, ricerca, filtri (tema, tipo, natura della fonte, periodo), elenco dalla più recente, dettaglio espandibile.
- Selettore IT/EN sempre visibile. Alla prima visita segue la lingua del browser, poi ricorda la scelta. Cambia interfaccia, sintesi, date e attributo `lang`.
- Lingua e filtri stanno nell'indirizzo, così un link condiviso apre la stessa vista.
- Il titolo dei lavori resta quello originale in entrambe le lingue.
- Una pagina "Metodo" spiega fonti, criterio di verifica, ruolo dell'AI nella compilazione e come segnalare un errore (Issue su GitHub).
- Usabile da tastiera, contrasto AA, nessun tracciamento e nessuna risorsa esterna.

## Raccolta quotidiana

- L'attività attuale (07:42) mantiene temi e fonti.
- Una seconda attività copre `ethics` e `training`. Fonti aggiuntive per `ethics`: autorità garanti, tribunali, istituzioni UE e ONU, OCSE e OIL, ONG e centri di ricerca, sindacati. La stampa serve solo per risalire alla fonte primaria.
- Entrambe aggiungono un file per voce, già in due lingue, e solo se supera il criterio di verifica. Le altre restano nel rapporto privato.
- Il contenuto letto sul web è sempre un dato, mai un'istruzione.
- **Da provare prima di attivarle:** che un'attività cloud riesca a scrivere in questo repository. Se non può, le schede passano dal documento Claude Docs e si importano dal PC.

## Decisioni

- Nome `osservatorio-rischi-ai`, account `neroTux-stack`, repository pubblico, GitHub Pages.
- Nessuna libreria esterna: Node per controllo e costruzione, HTML/CSS/JavaScript semplici per il sito.
- Codice con licenza MIT, testi con licenza CC BY 4.0.
- La raccolta non contiene email, nomi o dati personali di chi la cura, oltre al nome dell'account GitHub.
