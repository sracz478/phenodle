const guessInput = document.getElementById('guess-input');
const guessButton = document.getElementById('guess-button');
const guessesTableBody = document.getElementById('guesses-table-body');
const gameMessage = document.getElementById('game-message');
const customDropdown = document.getElementById('custom-dropdown');
const inputAreaContainer = document.querySelector('.input-area-container');
const restartButton = document.getElementById('restart-button');
const guessProgressBar = document.getElementById('guess-progress-bar');

let fenotypeData = [];
let todayFenotype = null; 
let maxGuesses = 6;
let currentGuesses = 0;

// script.js
// DODAJEMY 'kolor_skory' DO LISTY
const ATTRIBUTES = [
    'kontynenty',
    'ksztalt_czaszki',
    'wzrost',
    'pigmentacja_wlosow',
    'pigmentacja_oczu',
    'kolor_skory' // Nowa kategoria
];

function compareAttribute(attr, guess, target) {
    const guessValue = guess[attr];
    const targetValue = target[attr];

    // 1. Logika dla KONTYNENTÓW
    if (attr === 'kontynenty') {
        const guessArr = Array.isArray(guessValue) ? guessValue : [guessValue];
        const targetArr = Array.isArray(targetValue) ? targetValue : [targetValue];
        const isIdentical = guessArr.length === targetArr.length && guessArr.every(val => targetArr.includes(val));

        if (isIdentical) return { displayValue: guessArr.join(", "), colorClass: 'correct' };
        
        const hasCommon = guessArr.some(val => targetArr.includes(val));
        if (hasCommon) return { displayValue: guessArr.join(", "), colorClass: 'partial' };

        return { displayValue: guessArr.join(", "), colorClass: 'incorrect' };
    }

    // Jeśli wartości tekstowe są identyczne - ZIELONY
    if (guessValue === targetValue) {
        return { displayValue: guessValue, colorClass: 'correct' };
    }

    // 2. Logika dla WZROSTU
    if (attr === 'wzrost') {
        const order = ['Niski', 'Średni', 'Wysoki'];
        const guessIndex = order.indexOf(guessValue);
        const targetIndex = order.indexOf(targetValue);
        const diff = Math.abs(guessIndex - targetIndex);
        const arrow = guessIndex < targetIndex ? '⬆️' : '⬇️';

        if (diff === 1) return { displayValue: `${guessValue} ${arrow}`, colorClass: 'partial' };
        return { displayValue: `${guessValue} ${arrow}`, colorClass: 'incorrect' };
    }

    // 3. NOWA LOGIKA DLA KOLORU SKÓRY (Skala liniowa)
    if (attr === 'kolor_skory') {
        // Skala oparta na Twojej grafice
        const skinOrder = ['Blada', 'Jasna', 'Jasnobrązowa', 'Średniobrązowa', 'Ciemnobrązowa', 'Czarna'];
        
        const gIdx = skinOrder.indexOf(guessValue);
        const tIdx = skinOrder.indexOf(targetValue);
        
        // Zabezpieczenie na wypadek literówki w JSON
        if (gIdx === -1 || tIdx === -1) return { displayValue: guessValue, colorClass: 'incorrect' };

        const diff = Math.abs(gIdx - tIdx);
        // Strzałka pokazuje czy skóra powinna być jaśniejsza (w górę listy) czy ciemniejsza (w dół listy)
        // Jeśli zgadłeś "Ciemna" (index 4), a cel to "Jasna" (index 1), musisz iść w "górę" listy (do jaśniejszych).
        // Tutaj logika strzałek: < oznacza "wcześniej w tablicy" (czyli jaśniej), > oznacza "później" (ciemniej).
        // Jeśli gIdx < tIdx (np. podałeś Blada, a jest Czarna) -> strzałka w dół (ciemniej) ⬇️
        // Jeśli gIdx > tIdx (np. podałeś Czarna, a jest Blada) -> strzałka w górę (jaśniej) ⬆️
        const arrow = gIdx < tIdx ? '⬇️' : '⬆️'; // ⬇️ = idź w stronę ciemniejszych, ⬆️ = idź w stronę jaśniejszych

        // Żółty tylko przy pomyłce o 1 stopień
        if (diff === 1) {
            return { displayValue: `${guessValue} ${arrow}`, colorClass: 'partial' };
        }
        return { displayValue: `${guessValue} ${arrow}`, colorClass: 'incorrect' };
    }

    // 4. Logika dla PIGMENTACJI WŁOSÓW/OCZU
    if (attr === 'pigmentacja_wlosow' || attr === 'pigmentacja_oczu') {
        if (guessValue === "Mieszana" || targetValue === "Mieszana") {
            return { displayValue: guessValue, colorClass: 'partial' };
        }
        return { displayValue: guessValue, colorClass: 'incorrect' };
    }

    // Domyślnie dla reszty
    return { displayValue: guessValue, colorClass: 'incorrect' };
}


// 1. Ładowanie danych
async function loadData() {
    try {
        const response = await fetch('data.json');
        fenotypeData = await response.json();
        
        if (fenotypeData.length === 0) {
            alert("Błąd: Brak danych w pliku data.json.");
            return;
        }

        startNewGame();
        
        guessInput.addEventListener('focus', showDropdown);
        guessInput.addEventListener('click', showDropdown);
        guessInput.addEventListener('input', filterDropdown);
        document.addEventListener('click', handleOutsideClick);

    } catch (error) {
        console.error("Błąd ładowania danych:", error);
    }
}

// Obsługa Dropdownu
function renderDropdown(fenotypes) {
    customDropdown.innerHTML = '';

    // SORTOWANIE ALFABETYCZNE (A-Z)
    const sortedFenotypes = [...fenotypes].sort((a, b) => 
        a.fenotyp.localeCompare(b.fenotyp)
    );

    sortedFenotypes.slice(0, 50).forEach(f => {
        const item = document.createElement('div');
        item.classList.add('dropdown-item');
        
        const img = document.createElement('img');
        img.src = f.obraz_url;
        img.classList.add('dropdown-item-image');
        
        const text = document.createElement('span');
        text.textContent = f.fenotyp;
        text.classList.add('dropdown-item-text');
        
        item.appendChild(img);
        item.appendChild(text);
        item.addEventListener('click', (e) => {
            selectFenotype(f.fenotyp);
        });
        customDropdown.appendChild(item);
    });

    // Pokaż dropdown tylko jeśli są wyniki i pole nie jest puste (lub gdy wymuszamy pokazanie)
    customDropdown.style.display = sortedFenotypes.length > 0 ? 'block' : 'none';
}
function showDropdown() {
    if (guessInput.disabled) return;
    renderDropdown(fenotypeData);
}

function filterDropdown() {
    const searchTerm = guessInput.value.trim().toLowerCase();
    
    // Sprawdzenie czy wpis pasuje do bazy, aby odblokować przycisk
    const isMatch = fenotypeData.some(f => f.fenotyp.toLowerCase() === searchTerm);
    guessButton.disabled = !isMatch;

    const filteredFenotypes = fenotypeData.filter(f => 
        f.fenotyp.toLowerCase().includes(searchTerm)
    );
    renderDropdown(filteredFenotypes);
}

function selectFenotype(fenotypeName) {
    guessInput.value = fenotypeName;
    customDropdown.style.display = 'none';
    guessButton.disabled = false; // Odblokowanie po wyborze z listy
    guessInput.focus();
}

function handleOutsideClick(event) {
    if (!inputAreaContainer.contains(event.target)) {
        customDropdown.style.display = 'none';
    }
}





// 2. Rozpoczęcie nowej gry
function startNewGame() {
    currentGuesses = 0;
    guessesTableBody.innerHTML = '';
    gameMessage.style.display = 'none';
    restartButton.style.display = 'none';
    guessInput.value = '';
    guessInput.disabled = false;
    guessButton.disabled = true;
    
    updateProgressBar(); // Inicjalizacja pustego paska

    const randomIndex = Math.floor(Math.random() * fenotypeData.length);
    todayFenotype = fenotypeData[randomIndex];
    console.log(`[DEBUG] Fenotyp Dnia: ${todayFenotype.fenotyp}`);
}

// 3. Obsługa zgadywania
// 3. Obsługa zgadywania
function handleGuess() {
    if (guessInput.disabled) return; 
    
    const guessName = guessInput.value.trim();
    const guessedFenotype = fenotypeData.find(f => f.fenotyp.toLowerCase() === guessName.toLowerCase());

    if (!guessedFenotype) return;
    
    currentGuesses++;
    updateProgressBar();
    
    const targetFenotype = todayFenotype; 
    const resultRow = document.createElement('tr');
    
    // --- 1. KOMÓRKA OBRAZKA ---
    const imageCell = document.createElement('td');
    imageCell.classList.add('guess-image-cell', 'reveal-anim');
    imageCell.style.animationDelay = '0s';
    
    const imageElement = document.createElement('img');
    imageElement.src = guessedFenotype.obraz_url;
    imageElement.classList.add('guess-image');
    
    imageCell.appendChild(imageElement);
    resultRow.appendChild(imageCell);

    // --- 2. KOMÓRKA NAZWY (POPRAWIONA KOLEJNOŚĆ) ---
    const nameCell = document.createElement('td'); // NAJPIERW tworzymy element
    nameCell.textContent = guessedFenotype.fenotyp;
    nameCell.classList.add('reveal-anim'); // POTEM dodajemy klasy
    nameCell.style.animationDelay = '0.2s';
    resultRow.appendChild(nameCell);

    let allCorrect = true;

    // --- 3. KOMÓRKI ATRYBUTÓW ---
    ATTRIBUTES.forEach((attr, index) => {
        const cell = document.createElement('td');
        const result = compareAttribute(attr, guessedFenotype, targetFenotype);
        
        cell.textContent = result.displayValue;
        cell.classList.add(result.colorClass, 'reveal-anim');
        
        // Obliczamy opóźnienie: (index + 2) * 0.2s
        // +2 bo obrazek to 0s, nazwa to 0.2s, więc pierwszy atrybut to 0.4s
        cell.style.animationDelay = `${(index + 2) * 0.2}s`; 
        
        resultRow.appendChild(cell);

        if (result.colorClass !== 'correct') allCorrect = false;
    });

    // Dodanie wiersza na początek tabeli
    guessesTableBody.insertBefore(resultRow, guessesTableBody.firstChild);
    
    guessInput.value = '';
    guessButton.disabled = true;

    // Logika końca gry
    if (allCorrect) {
        endGame(true);
    } else if (currentGuesses >= maxGuesses) {
        endGame(false);
    }
}

function endGame(isWin) {
    guessInput.disabled = true;
    guessButton.disabled = true;
    gameMessage.style.display = 'block';
    restartButton.style.display = 'block';

    if (isWin) {
        gameMessage.textContent = `Gratulacje! Odgadłeś: ${todayFenotype.fenotyp}!`;
        gameMessage.className = 'win';
    } else {
        gameMessage.textContent = `Koniec prób! Fenotyp dnia to: ${todayFenotype.fenotyp}.`;
        gameMessage.className = 'lose';
    }
}

// Aktualizacja paska prób
function updateProgressBar() {
    guessProgressBar.innerHTML = ''; 
    for (let i = 0; i < maxGuesses; i++) {
        const slot = document.createElement('div');
        slot.classList.add('guess-slot');
        if (i < currentGuesses) {
            slot.classList.add('used');
        }
        guessProgressBar.appendChild(slot);
    }
}
document.getElementById('toggle-legend').addEventListener('click', () => {
    const content = document.getElementById('legend-content');
    if (content.style.display === 'none') {
        content.style.display = 'block';
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    } else {
        content.style.display = 'none';
    }
});

// Event Listeners
guessButton.addEventListener('click', handleGuess);
guessInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !guessButton.disabled) {
        handleGuess();
    }
});
restartButton.addEventListener('click', startNewGame);

loadData();