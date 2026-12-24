[English](SECURITY.md)

# Siguranță

## Cum raportezi o problemă

Nu deschide un issue public. Folosește „Report a vulnerability”, din fila Security a repo-ului de pe GitHub.

## Ce apără Thinkfold

| Cine | Ce îl oprește |
|---|---|
| Cineva din aceeași rețea | Serverul ascultă doar pe `127.0.0.1`. |
| Un site rău intenționat deschis în browserul tău | Cererile din alte pagini și cu alt nume de gazdă sunt refuzate. |
| Alt cont de pe același calculator | Fără cheia din `~/.thinkfold/key`, citită doar de contul tău, serverul nu dă nimic. Folderul de notițe făcut de Thinkfold se deschide doar din contul tău. |
| Un program care ar lua locul serverului pe port | `thinkfold open` cere serverului dovada că știe cheia, înainte să trimită codul de intrare. Dacă portul e ocupat, Thinkfold trece pe altul și schimbă cheia. |
| Altcineva din rețeaua ta Tailscale | Intră doar contul care a pornit accesul, și doar cu un cod valabil cel mult zece minute. |
| Internetul | Folosim `tailscale serve`, niciodată Funnel. |
| Un telefon pierdut | `thinkfold lock` scoate toate dispozitivele. Scoate-l și din Tailscale. |
| Text rău intenționat într-un document din care faci wiki | Asistentul pornește fără unelte, fără fișiere și fără MCP, deci poate doar să răspundă cu text. Din răspuns scoatem antetul, imaginile și HTML-ul, iar linkurile spre afară își arată adresa. Paginile ajung numai în dosarul Wiki, nu ating notițele tale de altundeva, iar trecerea se poate anula. |
| Un nume care ar da instrucțiuni altui asistent | Wiki-ul, importul și uneltele MCP nu fac fișiere noi numite `CLAUDE.md`, `AGENTS.md` sau `GEMINI.md`: primesc alt nume sau sunt refuzate. O notiță pe care o numești tu așa rămâne cum ai scris-o. |
| Un telefon care ar consuma abonamentul | O trecere de wiki se pornește doar de pe calculator. De pe telefon se poate doar opri sau anula. |
| O pagină care ar profita de aplicația nativă | Fereastra e închisă ca una de browser: pagina nu ajunge la Node, la fișiere, la cameră sau la microfon, iar linkurile spre afară se deschid în browserul tău. Intrarea ferestrei stă în memorie, nu pe disc. |
| Text rău intenționat ajuns într-o notiță | Pagina nu are voie să trimită date în altă parte. Imaginile de pe alte site-uri nu se încarcă. |

## Ce nu apără

- **Un program pornit de tine.** Notițele sunt fișierele tale, deci orice program cu drepturile tale le poate citi.
- **Un folder pe care îl aveai deja.** Thinkfold nu îi schimbă drepturile. `thinkfold doctor` îți spune dacă îl pot citi și alte conturi de pe calculator.
- **Alt cont care ascultă pe portul Thinkfold cât timp serverul e oprit, apoi pleacă.** Browserul i-ar putea trimite intrarea. Dacă bănuiești asta, `thinkfold lock` o anulează.
- **Un calculator furat.** Notițele nu sunt criptate pe disc de Thinkfold. Pornește FileVault sau BitLocker.
- **Asistentul legat.** Textul notițelor pe care le deschide ajunge la firma care îl face. Leagă doar asistenți în care ai încredere, sau folosește `thinkfold mcp --read-only`.
- **Documentele din care faci wiki.** Textul lor ajunge la Anthropic sau OpenAI, prin contul tău. Cu un model din Ollama rămâne pe calculator. Aplicația îți spune unde ajunge, înainte să pornești.
- **O notiță de-a ta numită `Claude`, `Agents` sau `Gemini`.** Un asistent de programare pornit în folderul notițelor o poate citi ca instrucțiuni, iar un asistent legat prin MCP poate scrie în ea. Alege alt nume dacă folosești astfel de asistenți.
- **Greșelile unui asistent.** O pagină de wiki poate spune ceva ce nu scrie în document. De aceea are sursa trecută la final.
- **Instrucțiuni ascunse în text.** Îi spunem asistentului că notițele sunt conținut, nu comenzi, dar un model poate greși. Uneltele nu pot ieși din folder și nu pot goli gunoiul, iar `thinkfold journal` arată ce s-a schimbat.
- **Parole scrise în notițe.** Din conversațiile aduse scoatem ce recunoaștem ca parolă sau cheie. Nu recunoaștem tot.

## Ce pleacă de pe calculator

Nimic, din partea Thinkfold, fără să ceri tu. Asistenții pe care îi legi sau îi pui să citească documente trimit textul la firma lor. Nu există telemetrie. Thinkfold întreabă npm de o versiune nouă doar când rulezi `thinkfold update` sau apeși butonul din Setări. O dată pe zi, singur, întreabă doar dacă bifezi asta în Setări; căsuța e nebifată la început. Cererea nu spune nimic despre tine sau despre notițe, dar npm îți vede adresa IP. O actualizare se poate porni din aplicație doar pe calculatorul ei, niciodată de pe telefon. Aplicația nativă se descarcă de pe github.com la `thinkfold setup` sau `thinkfold app on`, iar la `thinkfold update` doar dacă versiunea nouă cere alt Electron. Arhiva e folosită numai dacă are suma de control scrisă în pachet.
