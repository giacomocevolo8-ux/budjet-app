# Budget Settimanale (PWA)

HTML + CSS + JS vanilla, nessuna libreria. Dati in `localStorage`, importi in centesimi.
File: `index.html`, `style.css`, `app.js`, `manifest.json`, `service-worker.js`, `icons/`.

## Sezioni
- **Settimana**: Macchina e Quotidiano (limite che riparte ogni lunedì), fondi che si accumulano (Regali, Viaggi e feste, Vestiti e scarpe), tetti dell'anno (ita, Scuola), spese, saldo del salvadanaio in evidenza. In alto a destra: Storico e Impostazioni.
- **Salvadanaio**: il totale reale dei soldi. Saldo = movimenti (saldo iniziale, versamenti e prelievi manuali, guadagni, allineamenti) − tutte le spese: ogni spesa si riflette subito. Il budget settimanale è solo un limite di spesa. "Allinea al saldo reale" registra la differenza con il totale scritto a mano (movimento eliminabile; se la differenza è zero non registra nulla).
- **Ricorrenti**: spese fisse fuori dal budget settimanale (mensili, trimestrali, ogni 4 mesi, annuali) con costo equivalente al mese/settimana e prossima scadenza.
- **Anno**: totali dell'anno solare, netto, proiezione delle ricorrenti, grafico mensile, elenco guadagni.

## Aspetto (rifatto il 31/12/2026)
- Tre colori con un significato: blu = settimana, verde acqua = si accumula, oro = tetto dell'anno. Il rosso solo sotto zero. Le voci si riconoscono dall'icona (`ICONS` in `app.js`). Tema chiaro e scuro automatici; nessun carattere o immagine da internet.
- Arco della settimana: la parte accesa è quanto resta di macchina e quotidiano, la stella è quanto resta della settimana. Se la stella è più avanti della luce, si sta spendendo in fretta.
- Tetto di ita: pieno = speso, tratteggiato = già destinato a Sito e Oggetti in vendita.
- Salvadanaio: andamento del saldo dall'ultimo allineamento. Storico: ultime 12 settimane; oltre 4 volte il limite la barra è interrotta e porta la cifra.
- Il + è al centro della barra in basso, in tutte le sezioni, e apre subito la spesa; in cima al foglio si passa al guadagno.

## Dati (versione 5)
`{ version, settings: { budgets, yearly, fundStart }, expenses, incomes, sources, recurring, piggy: { movements, archive, alignedAt, needsAlign } }`

- Voci (`expenses[].cat`): `macchina`, `altro` (a schermo «Quotidiano»), `regali`, `viaggi`, `vestiti`, `ita`, `scuola`.
- `settings.budgets`: importi a settimana validi da una data (`from`, inizio di una settimana), in centesimi. Quote approvate il 31/12/2026: dall'1/1/2027 regali 775, viaggi 1250, vestiti 575; dal 30/8/2027 viaggi 150. Se si cambia una quota dalle Impostazioni, i cambi futuri già programmati restano.
- Le settimane vanno dal lunedì alla domenica. Unica eccezione: quella del 28/12/2026 è divisa in due (28-31 dicembre e 1-3 gennaio), così il piano 2027 parte da zero il 1° gennaio (`weekOf`, `weekEnd`, `nextWeek`).
- `settings.fundStart`: giorno da cui i fondi si accumulano (1/1/2027, poi ogni lunedì). Disponibile = quote dalla partenza alla settimana in corso − spese della voce da quella data. Può andare sotto zero.
- `settings.yearly`: tetti per anno solare (`from` = anno). Valgono anche per gli anni dopo finché non si cambiano: da rivedere a fine 2027. Il residuo non passa all'anno dopo.
- `recurring[].fund` = `ita` (Sito e Oggetti in vendita): alla scadenza scalano da sole dal tetto di ita, quindi non vanno inserite anche come spesa.
- I fondi e i tetti sono solo limiti: non spostano soldi e non cambiano il saldo.
- `piggy.movements`: movimenti di tipo `initial`, `manual`, `income`, `align`. Il saldo iniziale (+20,00 €, id `saldo-iniziale`) esiste una sola volta.
- `piggy.archive`: le chiusure settimanali e le rettifiche (`week`, `adjust`) della versione 2. Non entrano nel saldo: contavano due volte soldi già presenti nei conti.
- `piggy.alignedAt`: data dell'ultimo allineamento. `piggy.needsAlign`: fa comparire l'avviso dopo una migrazione, finché non si allinea.
- `recurring[].past` (facoltativo): periodi chiusi `{ until, amount, freq, renewal }`. Le scadenze fino a `until` tengono l'importo di allora; dopo valgono i dati attuali della voce. Usato dal 27/12/2026 per «Oggetti in vendita» (30 € ogni 3 mesi fino al 31/12/2026, poi 1,68 € ogni 4 mesi).
- Le Ricorrenti non toccano il saldo: se ne occupa l'allineamento.
- Migrazione automatica 1 → 2 → 3 → 4 → 5 (`migrate()` in `app.js`), anche negli import JSON. Prima di migrare i dati vecchi vengono copiati in `budget-settimanale-backup-v1`, `-v2`, `-v3` o `-v4`, a seconda della versione.
- Prima di un import o di "Cancella tutto" i dati attuali vengono copiati in `budget-settimanale-backup-ultimo`. Le copie si esportano da Impostazioni → Copie di sicurezza.
- Se i dati nello storage non sono leggibili, il testo originale resta in `budget-settimanale-illeggibile` e non viene sovrascritto finché non si fa una modifica.

## Test con data simulata
Aggiungi `?oggi=AAAA-MM-GG` all'URL (es. `index.html?oggi=2026-10-12`). In questa modalità l'app parte da una copia dei dati veri e salva solo in `budget-settimanale-test`: i dati veri non vengono toccati. Appare una barra arancione in alto.

## Aggiornare l'app sull'iPhone
Il service worker usa la cache `budget-v5`. Quando cambi i file, aumenta il numero (`budget-v6`, …) in `service-worker.js`: l'app scarica la nuova versione e si ricarica da sola (alla prima volta dopo una pubblicazione servono due aperture).
