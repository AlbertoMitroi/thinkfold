// Aplicația își ține setările și ciornele în `localStorage`. În demo nu are voie să rămână nimic după închidere.
Object.defineProperty(window, 'localStorage', { configurable: true, get: () => sessionStorage })

// Workerul Excalidraw pentru fonturi nu pornește nici aici. Fără `Worker`, ia direct calea de pe firul principal, fără eroare.
Reflect.deleteProperty(window, 'Worker')
