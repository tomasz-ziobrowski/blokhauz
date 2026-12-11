// PCHLI TARG BLOKHAUZ 3 - 1:1 Web Implementation
// TRUE 1:1 clone with ASCII art, chrome borders, horizontal menu

const screen = document.getElementById('screen');
const content = document.getElementById('content');

// State
let currentView = 'splash';
let menuIdx = 0;
let kategoriaIdx = 0;
let ogloszenieIdx = 0;
let selectedKategoriaKey = null;
let tickerIndex = 0;
let tickerPos = 0;
let blinkState = false;
let screenRows = 40;
let screenCols = 100;
let loadingProgress = 0;

// Content cache
let CONTENT = {
    logo: '',
    navigation: [],
    ticker: [],
    kategorie: {},
    kategorieOrder: [],
    regulamin: [],
    historia: '',
    towarzyskie: [],
    cytaty: [],
    pogoda: {},
    wrozby: [],
    screens: {},
    art: {}  // ASCII art files
};

// ZX Spectrum loading screen (authentic tape loading with border stripes)
let loadingAnimFrame = 0;

function showLoadingBar(message, progress) {
    let output = '';
    
    // ZX Spectrum tape loading: BORDER filled with fast-flashing stripes
    // Center is BLACK screen (where game/image would load)
    // Border stripes: Cyan and Red alternating VERY fast (50Hz PAL)
    loadingAnimFrame++;
    
    const borderSize = 6; // Border thickness (top, bottom, left, right)
    const screenWidth = screenCols;
    const screenHeight = screenRows - 2; // -2 for ticker/statusbar
    
    for (let row = 0; row < screenHeight; row++) {
        // Check if this row is in the border (top or bottom)
        const isTopBorder = row < borderSize;
        const isBottomBorder = row >= screenHeight - borderSize;
        const isBorder = isTopBorder || isBottomBorder;
        
        if (isBorder) {
            // BORDER: flashing stripes (full width)
            const useCyan = (row + loadingAnimFrame) % 2 === 0;
            const color = useCyan ? 'c-art' : 'c-danger'; // Cyan / Red
            output += c(repeat('█', screenWidth), color) + '\n';
        } else {
            // CENTER: black screen with side borders
            const useCyan = (row + loadingAnimFrame) % 2 === 0;
            const borderColor = useCyan ? 'c-art' : 'c-danger';
            
            // Left border
            const leftBorder = c(repeat('█', borderSize), borderColor);
            
            // Center (black screen - where loading screen would appear)
            const centerWidth = screenWidth - (borderSize * 2);
            let centerContent = '';
            
            // Show "LOADING" text in the middle
            if (row === Math.floor(screenHeight / 2)) {
                centerContent = c(center('LOADING', centerWidth), 'c-text');
            } else if (row === Math.floor(screenHeight / 2) + 1) {
                const spinnerFrames = ['|', '/', '—', '\\'];
                const spinner = spinnerFrames[loadingAnimFrame % spinnerFrames.length];
                centerContent = c(center(spinner, centerWidth), 'c-text');
            } else {
                centerContent = c(repeat(' ', centerWidth), 'c-text'); // Black screen
            }
            
            // Right border
            const rightBorder = c(repeat('█', borderSize), borderColor);
            
            output += leftBorder + centerContent + rightBorder + '\n';
        }
    }
    
    // Bottom status bar
    const tickerText = 'K128 TAPE LOADING SYSTEM';
    output += c(center(tickerText, screenCols), 'c-panel') + '\n';
    output += c(repeat('█', screenCols), 'c-panel') + '\n';
    
    content.innerHTML = output;
}

// Scale ASCII art to fit width
function scaleAsciiArt(artText, maxWidth) {
    if (!artText) return '';
    
    const lines = artText.split('\n');
    const currentWidth = Math.max(...lines.map(l => l.length));
    
    // If already fits, return as-is
    if (currentWidth <= maxWidth) {
        return artText;
    }
    
    // Simple scaling: take every Nth character
    const scale = currentWidth / maxWidth;
    const scaledLines = lines.map(line => {
        let scaled = '';
        for (let i = 0; i < maxWidth; i++) {
            const srcIdx = Math.floor(i * scale);
            scaled += line[srcIdx] || ' ';
        }
        return scaled;
    });
    
    return scaledLines.join('\n');
}

// Load ASCII art files
async function loadArt() {
    const artFiles = [
        'puszki', 'zlom', 'butelki', 'zywnosc', 'paliwo', 
        'ekwipunek', 'uzbrojenie', 'artefakt', 'romance'
    ];
    
    for (const name of artFiles) {
        try {
            const resp = await fetch(`art/${name}.txt`);
            if (resp.ok) {
                CONTENT.art[name] = await resp.text();
            }
        } catch (err) {
            console.warn(`Failed to load art/${name}.txt:`, err);
        }
    }
}

// Load content from files
async function loadContent() {
    try {
        const totalSteps = 10;
        let currentStep = 0;
        let flashTimer;
        
        // Start flashing animation for loading screen (VERY FAST - authentic ZX Spectrum 50Hz)
        flashTimer = setInterval(() => {
            if (currentStep < totalSteps) {
                const progress = (currentStep / totalSteps) * 100;
                showLoadingBar('', progress);
            }
        }, 20); // Flash every 20ms (50Hz - authentic ZX Spectrum PAL timing!)
        
        const updateProgress = (message) => {
            currentStep++;
            const progress = (currentStep / totalSteps) * 100;
            showLoadingBar(message, progress);
        };
        
        console.log('Loading content files...');
        updateProgress('Ładowanie logo...');
        
        // Load ASCII art
        const logoResp = await fetch('art/logo.txt');
        if (!logoResp.ok) throw new Error(`Failed to load logo.txt`);
        CONTENT.logo = await logoResp.text();
        
        updateProgress('Ładowanie ASCII art...');
        await loadArt();
        
        updateProgress('Ładowanie nawigacji...');
        // Load navigation
        const navResp = await fetch('content/navigation.html');
        const navText = await navResp.text();
        const navDoc = new DOMParser().parseFromString(navText, 'text/html');
        CONTENT.navigation = Array.from(navDoc.querySelectorAll('#menu-glowne .menu-item')).map(item => ({
            label: item.textContent.trim(),
            page: item.dataset.page,
            nav: item.dataset.nav === 'ogloszenia' ? 'kategorie' : item.dataset.nav
        }));
        
        updateProgress('Ładowanie tickera...');
        // Load ticker
        const tickerResp = await fetch('content/ticker.html');
        const tickerText = await tickerResp.text();
        const tickerDoc = new DOMParser().parseFromString(tickerText, 'text/html');
        CONTENT.ticker = Array.from(tickerDoc.querySelectorAll('.ticker-msg')).map(el => el.textContent.trim());
        
        updateProgress('Ładowanie kategorii...');
        // Load kategorie
        const katResp = await fetch('content/kategorie.html');
        const katText = await katResp.text();
        const katDoc = new DOMParser().parseFromString(katText, 'text/html');
        
        // Parse kategorie order from navigation
        const katOrderItems = navDoc.querySelectorAll('#kategorie-kolejnosc .kategoria-key');
        CONTENT.kategorieOrder = Array.from(katOrderItems).map(el => el.textContent.trim());
        
        // Parse each kategoria
        katDoc.querySelectorAll('section.kategoria').forEach(section => {
            const key = section.dataset.key;
            const kat = {
                key: key,
                nazwa: section.querySelector('h1').textContent.trim(),
                ikona: section.dataset.ikona || '■',
                strona: section.dataset.strona || '110',
                ogloszenia: []
            };
            
            section.querySelectorAll('.ogloszenie').forEach(og => {
                kat.ogloszenia.push({
                    id: og.dataset.id || '0',
                    nazwa: og.querySelector('h2').textContent.trim(),
                    opis: og.querySelector('p').textContent.trim(),
                    cena: og.dataset.cena || '1',
                    sprzedawca: og.dataset.sprzedawca || 'Nieznany',
                    stan: og.dataset.stan || 'UŻYWANY',
                    art: key || 'artefakt'  // Use category key as art file name
                });
            });
            
            CONTENT.kategorie[key] = kat;
        });
        
        updateProgress('Ładowanie tekstów...');
        // Load regulamin
        const regResp = await fetch('content/regulamin.html');
        const regText = await regResp.text();
        const regDoc = new DOMParser().parseFromString(regText, 'text/html');
        CONTENT.regulamin = Array.from(regDoc.querySelectorAll('section')).map(section => ({
            title: section.querySelector('h2').textContent.trim(),
            content: section.querySelector('p').textContent.trim()
        }));
        
        // Load historia
        const histResp = await fetch('content/historia.html');
        const histText = await histResp.text();
        const histDoc = new DOMParser().parseFromString(histText, 'text/html');
        CONTENT.historia = histDoc.querySelector('article').textContent.trim();
        
        updateProgress('Ładowanie ogłoszeń...');
        // Load towarzyskie
        const towResp = await fetch('content/towarzyskie.html');
        const towText = await towResp.text();
        const towDoc = new DOMParser().parseFromString(towText, 'text/html');
        CONTENT.towarzyskie = Array.from(towDoc.querySelectorAll('.ogloszenie')).map(el => 
            el.textContent.trim()
        );
        
        updateProgress('Ładowanie cytatów...');
        // Load cytaty
        const cytResp = await fetch('content/cytaty.html');
        const cytText = await cytResp.text();
        const cytDoc = new DOMParser().parseFromString(cytText, 'text/html');
        CONTENT.cytaty = Array.from(cytDoc.querySelectorAll('.cytat')).map(el => ({
            tekst: el.querySelector('.tekst').textContent.trim(),
            autor: el.querySelector('.autor').textContent.trim()
        }));
        
        updateProgress('Ładowanie pogody...');
        // Load pogoda
        const pogResp = await fetch('content/pogoda.html');
        const pogText = await pogResp.text();
        const pogDoc = new DOMParser().parseFromString(pogText, 'text/html');
        const strefaEl = pogDoc.querySelector('.strefa-blokhauz');
        CONTENT.pogoda = {
            strefa: strefaEl ? strefaEl.textContent.trim() : 'Brak danych',
            ostrzezenia: Array.from(pogDoc.querySelectorAll('.ostrzezenie')).map(el => el.textContent.trim())
        };
        
        updateProgress('Ładowanie wróżb...');
        // Load wrozby
        const wrozResp = await fetch('content/wrozby.html');
        const wrozText = await wrozResp.text();
        const wrozDoc = new DOMParser().parseFromString(wrozText, 'text/html');
        CONTENT.wrozby = Array.from(wrozDoc.querySelectorAll('.wrozba')).map(el => el.textContent.trim());
        
        updateProgress('Ładowanie ustawień...');
        // Load screens metadata
        const scrResp = await fetch('content/screens.html');
        const scrText = await scrResp.text();
        const scrDoc = new DOMParser().parseFromString(scrText, 'text/html');
        
        const statusbarSection = scrDoc.querySelector('#statusbar-nav');
        if (statusbarSection) {
            CONTENT.screens.statusbar = {};
            statusbarSection.querySelectorAll('li[data-page]').forEach(li => {
                CONTENT.screens.statusbar[li.dataset.page] = li.textContent.trim();
            });
        }
        
        const globalSection = scrDoc.querySelector('#global-deco');
        if (globalSection) {
            CONTENT.screens.global = {
                hpBar: globalSection.querySelector('[name="hp-bar"]')?.content || '████████░░',
                radBar: globalSection.querySelector('[name="rad-bar"]')?.content || '██████░░░░',
                name: globalSection.querySelector('[name="statusbar-name"]')?.content || 'BLOKHAUZ-3'
            };
        }
        
        updateProgress('Gotowe!');
        console.log('✓✓✓ All content loaded!');
        
        // Keep flashing for 5 seconds at 100% (authentic 50Hz stripes!)
        const finalFlashTimer = setInterval(() => {
            showLoadingBar('', 100);
        }, 20); // 20ms = 50Hz (ZX Spectrum PAL frequency)
        
        // Show initial loading screen for 5 seconds
        if (!hasShownInitialLoading) {
            hasShownInitialLoading = true;
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
        
        // Stop flashing
        clearInterval(flashTimer);
        clearInterval(finalFlashTimer);
        
    } catch (err) {
        console.error('Error loading content:', err);
        content.innerHTML = c('BŁĄD ŁADOWANIA\n\n' + err.message + '\n\nSprawdź konsolę (F12).', 'c-danger');
        throw err;
    }
}

// Color utilities
function c(text, colorClass) {
    return `<span class="${colorClass}">${text}</span>`;
}

function repeat(char, count) {
    return char.repeat(Math.max(0, count));
}

function padRight(text, width) {
    const stripped = text.replace(/<[^>]*>/g, '');
    const padding = Math.max(0, width - stripped.length);
    return text + repeat(' ', padding);
}

function center(text, width) {
    const stripped = text.replace(/<[^>]*>/g, '');
    const padding = Math.floor((width - stripped.length) / 2);
    return repeat(' ', padding) + text;
}

function wrapText(text, width) {
    const words = text.split(' ');
    let lines = [];
    let currentLine = '';
    
    words.forEach(word => {
        if ((currentLine + word).length > width) {
            if (currentLine) lines.push(currentLine.trimEnd());
            currentLine = word + ' ';
        } else {
            currentLine += word + ' ';
        }
    });
    if (currentLine) lines.push(currentLine.trimEnd());
    
    return lines;
}

// Draw header (2 lines)
function drawHeader(pageNum, title) {
    const line1 = c(repeat('█', screenCols), 'c-header');
    const left = '█▓░  TABLICA OGŁOSZEŃ BLOKHAUZ 3 ░▓█';
    const right = `█ STR.${pageNum} █`;
    const centerText = ` ${title.toUpperCase()} `;
    
    let line2 = repeat('░', screenCols);
    // Simple overlay
    const leftPart = c(left, 'c-header');
    const centerPart = c(centerText, 'c-header');
    const rightPart = c(right, 'c-price-box');
    
    return line1 + '\n' + c(padRight(left, screenCols - right.length), 'c-header') + rightPart;
}

// Draw statusbar (2 lines)
function drawStatusbar(page) {
    const hpBar = CONTENT.screens.global?.hpBar || '████████░░';
    const radBar = CONTENT.screens.global?.radBar || '██████░░░░';
    const name = CONTENT.screens.global?.name || 'BLOKHAUZ-3';
    
    const nav = CONTENT.screens.statusbar?.[page] || CONTENT.screens.statusbar?.['default'] || ' ESC=COFNIJ  Q=WYJŚCIE';
    
    const line1 = c(repeat('█', screenCols), 'c-pipboy');
    const leftBar = `█ ${name} █ HP:${hpBar} █ RAD:${radBar} █`;
    const rightBar = ` ${nav} █`;
    
    const line2 = c(padRight(leftBar, screenCols - rightBar.length), 'c-pipboy') + c(rightBar, 'c-pipboy');
    
    return line1 + '\n' + line2;
}

// Draw chrome borders (▓░ on left, ░▓ on right)
function drawChrome(innerContent) {
    const lines = innerContent.split('\n');
    const output = [];
    
    lines.forEach(line => {
        // Add chrome: ▓░ ... ░▓
        output.push(c('▓', 'c-deco') + c('░', 'c-deco') + line + c('░', 'c-deco') + c('▓', 'c-deco'));
    });
    
    return output.join('\n');
}

// Render splash screen
function renderSplash() {
    let lines = [];
    
    // Header
    lines.push(drawHeader('000', 'PCHLI TARG BLOKHAUZ 3'));
    
    // Logo (centered)
    const logoLines = CONTENT.logo.split('\n');
    const topPadding = Math.floor((screenRows - 10 - logoLines.length) / 2);
    
    for (let i = 0; i < topPadding; i++) {
        lines.push(repeat(' ', screenCols));
    }
    
    logoLines.forEach(line => {
        const centered = center(line, screenCols);
        if (line.includes('▓▒░') || line.includes('BLOKHAUZ')) {
            lines.push(c(centered, 'c-logo'));
        } else if (line.includes('█')) {
            lines.push(c(centered, 'c-splash'));
        } else {
            lines.push(c(centered, 'c-logo'));
        }
    });
    
    lines.push(repeat(' ', screenCols));
    
    const blinkText = '█▓░  NACIŚNIJ DOWOLNY KLAWISZ  ░▓█';
    if (blinkState) {
        lines.push(c(center(blinkText, screenCols), 'c-pipboy'));
    } else {
        lines.push(c(center(repeat('█', blinkText.length), screenCols), 'c-splash'));
    }
    
    // Fill to statusbar
    while (lines.length < screenRows - 4) {
        lines.push(repeat(' ', screenCols));
    }
    
    // Separator + ticker
    lines.push(c(repeat('░▒▓█▓▒░'.repeat(20), screenCols), 'c-deco'));
    const tickerText = CONTENT.ticker[tickerIndex] || '';
    const tickerVisible = (tickerText + '   ░▒▓░   ').repeat(3).substring(tickerPos, tickerPos + screenCols);
    lines.push(c(tickerVisible.padEnd(screenCols), 'c-cena'));
    
    // Statusbar
    lines.push(drawStatusbar('splash'));
    
    content.innerHTML = lines.join('\n');
}

// Render menu (horizontal bar)
function renderMenu() {
    let lines = [];
    
    // Header
    lines.push(drawHeader('100', 'MENU GŁÓWNE'));
    
    // Logo
    const logoLines = CONTENT.logo.split('\n');
    const logoStart = 2;
    
    for (let i = 0; i < logoStart; i++) {
        lines.push(repeat(' ', screenCols));
    }
    
    logoLines.forEach(line => {
        lines.push(c(center(line, screenCols), 'c-logo'));
    });
    
    // Cytat (optional)
    if (CONTENT.cytaty.length > 0) {
        const cytat = CONTENT.cytaty[0];
        lines.push(repeat(' ', screenCols));
        lines.push(c(center(cytat.tekst, screenCols), 'c-deco'));
        lines.push(c(center(`— ${cytat.autor}`, screenCols), 'c-text'));
    }
    
    // Fill to menu bar
    while (lines.length < screenRows - 12) {
        lines.push(repeat(' ', screenCols));
    }
    
    // Menu bar (horizontal positions)
    const itemW = 16;
    const totalW = itemW * CONTENT.navigation.length;
    const startX = Math.floor((screenCols - totalW) / 2);
    
    // Background bars
    for (let i = 0; i < 4; i++) {
        lines.push(c(repeat('█', screenCols), 'c-panel'));
    }
    
    // Replace middle 2 lines with menu items
    let menuLine1 = repeat('█', screenCols);
    let menuLine2 = repeat('█', screenCols);
    
    CONTENT.navigation.forEach((item, i) => {
        const x = startX + i * itemW;
        const label = ` ${i + 1}.${item.label} `.padEnd(itemW).substring(0, itemW);
        const pageStr = `STR.${item.page}`.padStart(itemW);
        
        if (i === menuIdx) {
            // Replace in menuLine with highlight
            menuLine1 = menuLine1.substring(0, x) + label + menuLine1.substring(x + itemW);
            menuLine2 = menuLine2.substring(0, x) + pageStr + menuLine2.substring(x + itemW);
        }
    });
    
    lines[lines.length - 3] = c(menuLine1, 'c-panel');
    
    // Rewrite with highlights
    lines[lines.length - 3] = c(repeat('█', screenCols), 'c-panel');
    lines[lines.length - 2] = '';
    
    let menuRow = '';
    CONTENT.navigation.forEach((item, i) => {
        const x = startX + i * itemW;
        const label = ` ${i + 1}.${item.label} `.padEnd(itemW).substring(0, itemW);
        
        while (menuRow.length < x) menuRow += '█';
        
        if (i === menuIdx) {
            menuRow += c(label, 'c-highlight');
        } else {
            menuRow += c(label, 'c-panel');
        }
    });
    
    while (menuRow.replace(/<[^>]*>/g, '').length < screenCols) {
        menuRow += c('█', 'c-panel');
    }
    
    lines[lines.length - 3] = menuRow;
    
    // Page numbers row
    let pageRow = '';
    CONTENT.navigation.forEach((item, i) => {
        const x = startX + i * itemW;
        const pageStr = `STR.${item.page}`.padEnd(itemW).substring(0, itemW);
        
        while (pageRow.replace(/<[^>]*>/g, '').length < x) pageRow += c('█', 'c-panel');
        
        if (i === menuIdx) {
            pageRow += c(pageStr, 'c-cena');
        } else {
            pageRow += c(repeat('█', itemW), 'c-panel');
        }
    });
    
    while (pageRow.replace(/<[^>]*>/g, '').length < screenCols) {
        pageRow += c('█', 'c-panel');
    }
    
    lines[lines.length - 2] = pageRow;
    
    // Hint line
    const hint = ' ←/→ WYBÓR  ENTER/SPACJA WEJDŹ  Q WYJŚCIE ';
    lines.push(c(hint.padEnd(screenCols), 'c-pipboy'));
    
    // Separator + ticker
    lines.push(c(repeat('░▒▓█▓▒░'.repeat(20), screenCols), 'c-header'));
    const tickerText = CONTENT.ticker[tickerIndex] || '';
    const tickerVisible = (tickerText + '   ░▒▓░   ').repeat(3).substring(tickerPos, tickerPos + screenCols);
    lines.push(c(tickerVisible.padEnd(screenCols), 'c-cena'));
    
    // Statusbar
    lines.push(drawStatusbar('menu'));
    
    content.innerHTML = lines.join('\n');
}

// Render kategorie (SINGLE COLUMN + ASCII art preview on RIGHT)
function renderKategorie() {
    let lines = [];
    
    // Header
    lines.push(drawHeader('109', 'WYBIERZ KATEGORIĘ'));
    
    // Split screen: LEFT = single column list, RIGHT = ASCII art
    const splitX = 40; // Split at column 40
    const leftW = splitX - 2;
    const rightW = screenCols - splitX - 4;
    
    // Initialize lines
    for (let i = 0; i < 32; i++) {
        lines.push(repeat(' ', screenCols));
    }
    
    // LEFT SIDE: Category list (single column, 8 items)
    const itemH = 3;
    const baseY = 2;
    
    let listLines = [];
    
    CONTENT.kategorieOrder.forEach((key, i) => {
        const kat = CONTENT.kategorie[key];
        const isSel = (i === kategoriaIdx);
        
        const boxChar = isSel ? '█' : '▓';
        const labelColor = isSel ? 'c-highlight' : 'c-text';
        
        // Build item (3 lines)
        const topLine = repeat(boxChar, leftW);
        const label = ` ${i + 1}. ${kat.ikona} ${kat.nazwa} `.padEnd(leftW - 2).substring(0, leftW - 2);
        const labelLine = boxChar + label + boxChar;
        const info = `  ${kat.ogloszenia.length} ogł. STR.${kat.strona}`.padEnd(leftW - 2).substring(0, leftW - 2);
        const infoLine = boxChar + info + boxChar;
        
        listLines.push(c(topLine, labelColor));
        listLines.push(c(labelLine, labelColor));
        listLines.push(c(infoLine, isSel ? 'c-cena' : labelColor));
    });
    
    // RIGHT SIDE: ASCII art preview (scaled)
    const selKey = CONTENT.kategorieOrder[kategoriaIdx];
    let artLines = [];
    
    if (selKey && CONTENT.art[selKey]) {
        // Title
        artLines.push(c(repeat('█', rightW), 'c-deco'));
        artLines.push(c(center(` ${CONTENT.kategorie[selKey].nazwa} `, rightW), 'c-deco'));
        artLines.push(c(repeat('▓', rightW), 'c-deco'));
        artLines.push('');
        
        // Scale ASCII art to fit right panel
        const scaledArt = scaleAsciiArt(CONTENT.art[selKey], rightW - 2);
        const artLinesList = scaledArt.split('\n').slice(0, 24);
        artLinesList.forEach(artLine => {
            artLines.push(c(center(artLine, rightW), 'c-art'));
        });
    } else {
        for (let i = 0; i < 24; i++) {
            artLines.push(c(repeat(' ', rightW), 'c-panel'));
        }
    }
    
    // Combine left list + right art
    const maxRows = Math.max(listLines.length, artLines.length);
    for (let i = 0; i < maxRows && i < 30; i++) {
        const leftPart = (listLines[i] || c(repeat(' ', leftW), 'c-text')).padEnd(leftW);
        const separator = c('  ║  ', 'c-deco');
        const rightPart = (artLines[i] || c(repeat(' ', rightW), 'c-panel')).padEnd(rightW);
        
        lines[baseY + i] = leftPart + separator + rightPart;
    }
    
    // Fill to statusbar
    while (lines.length < screenRows - 4) {
        lines.push(repeat(' ', screenCols));
    }
    
    // Separator + ticker
    lines.push(c(repeat('░▒▓█▓▒░'.repeat(20), screenCols), 'c-header'));
    const tickerText = CONTENT.ticker[tickerIndex] || '';
    const tickerVisible = (tickerText + '   ░▒▓░   ').repeat(3).substring(tickerPos, tickerPos + screenCols);
    lines.push(c(tickerVisible.padEnd(screenCols), 'c-cena'));
    
    // Statusbar
    lines.push(drawStatusbar('kategorie'));
    
    content.innerHTML = lines.join('\n');
}

// Render simple text pages with chrome
function renderTextPage(pageNum, title, textLines, page) {
    let lines = [];
    
    // Header
    lines.push(drawHeader(pageNum, title));
    
    // Top border of content box
    lines.push(c(repeat('█', screenCols), 'c-deco'));
    
    // Content with chrome
    textLines.forEach(line => {
        const chromed = c('▓░', 'c-deco') + padRight(line, screenCols - 4) + c('░▓', 'c-deco');
        lines.push(chromed);
    });
    
    // Bottom border
    while (lines.length < screenRows - 4) {
        const chromed = c('▓░', 'c-deco') + repeat(' ', screenCols - 4) + c('░▓', 'c-deco');
        lines.push(chromed);
    }
    
    lines.push(c(repeat('█', screenCols), 'c-deco'));
    
    // Separator + ticker
    lines.push(c(repeat('░▒▓█▓▒░'.repeat(20), screenCols), 'c-header'));
    const tickerText = CONTENT.ticker[tickerIndex] || '';
    const tickerVisible = (tickerText + '   ░▒▓░   ').repeat(3).substring(tickerPos, tickerPos + screenCols);
    lines.push(c(tickerVisible.padEnd(screenCols), 'c-cena'));
    
    // Statusbar
    lines.push(drawStatusbar(page));
    
    content.innerHTML = lines.join('\n');
}

// Render regulamin
function renderRegulamin() {
    let textLines = [repeat(' ', screenCols - 4)];
    
    CONTENT.regulamin.forEach((section, idx) => {
        const bullet = ['▓', '▒', '░', '█', '▄', '▀', '▌', '▐'][idx % 8];
        textLines.push(c(`${bullet} ${section.title}`, 'c-cena'));
        
        const wrapped = wrapText(section.content, screenCols - 8);
        wrapped.forEach(line => {
            textLines.push(c(`  ${line}`, 'c-text'));
        });
        textLines.push(repeat(' ', screenCols - 4));
    });
    
    renderTextPage('200', 'REGULAMIN TARGU', textLines, 'default');
}

// Render historia
function renderHistoria() {
    let textLines = [repeat(' ', screenCols - 4)];
    
    const wrapped = wrapText(CONTENT.historia, screenCols - 8);
    wrapped.forEach(line => {
        textLines.push(c(line, 'c-text'));
    });
    
    renderTextPage('201', 'O BAZARZE — HISTORIA', textLines, 'default');
}

// Render cytaty
function renderCytaty() {
    let textLines = [repeat(' ', screenCols - 4)];
    
    CONTENT.cytaty.forEach((cytat, i) => {
        const opens = ['▓▒░ «', '█▒░ «', '░▒▓ «'];
        const closes = ['» ░▒▓', '» ░▒█', '» ▓▒░'];
        
        textLines.push(c(`${opens[i % opens.length]} ${cytat.tekst} ${closes[i % closes.length]}`, 'c-text'));
        textLines.push(c(`    — ${cytat.autor}`, 'c-art'));
        textLines.push(repeat(' ', screenCols - 4));
    });
    
    renderTextPage('202', 'CYTATY DNIA', textLines, 'default');
}

// Render towarzyskie
function renderTowarzyskie() {
    let textLines = [repeat(' ', screenCols - 4)];
    
    CONTENT.towarzyskie.forEach((ogl, i) => {
        const colors = ['c-cena', 'c-danger', 'c-pipboy', 'c-art', 'c-panel', 'c-deco'];
        textLines.push(c(`▓▒░ [${i + 1}] ░▒▓`, colors[i % colors.length]));
        
        const wrapped = wrapText(ogl, screenCols - 8);
        wrapped.forEach(line => {
            textLines.push(c(line, 'c-text'));
        });
        textLines.push(repeat(' ', screenCols - 4));
    });
    
    renderTextPage('205', 'OGŁOSZENIA TOWARZYSKIE', textLines, 'default');
}

// Render pogoda
function renderPogoda() {
    let textLines = [repeat(' ', screenCols - 4)];
    
    const wrapped = wrapText(CONTENT.pogoda.strefa, screenCols - 8);
    wrapped.forEach(line => {
        textLines.push(c(line, 'c-text'));
    });
    
    textLines.push(repeat(' ', screenCols - 4));
    
    if (CONTENT.pogoda.ostrzezenia.length) {
        textLines.push(c('OSTRZEŻENIA:', 'c-danger'));
        CONTENT.pogoda.ostrzezenia.forEach(ostrz => {
            textLines.push(c(`⚠ ${ostrz}`, 'c-danger'));
        });
    }
    
    renderTextPage('206', 'PROGNOZA POGODY — SEKTOR B-7', textLines, 'default');
}

// Render wrozby
function renderWrozby() {
    let textLines = [repeat(' ', screenCols - 4)];
    
    const randomWrozba = CONTENT.wrozby[Math.floor(Math.random() * CONTENT.wrozby.length)] || 'Brak wróżb';
    
    const wrapped = wrapText(randomWrozba, screenCols - 8);
    wrapped.forEach(line => {
        textLines.push(c(`▒ ${line}`, 'c-text'));
    });
    
    textLines.push(repeat(' ', screenCols - 4));
    textLines.push(c(center('[Enter - kolejna wróżba | Esc - powrót]', screenCols - 4), 'c-pipboy'));
    
    renderTextPage('204', 'WRÓŻBY BLOKHAUZU', textLines, 'default');
}

// Show loading screen for page transitions
let isLoadingScreen = false;
let hasShownInitialLoading = false; // Track if we've shown initial loading

function showPageLoading() {
    // Only show on initial page load, not on transitions
    return;
}

// Routing
function render() {
    switch(currentView) {
        case 'splash':
            renderSplash();
            break;
        case 'menu':
            renderMenu();
            break;
        case 'gielda':
        case 'kategorie':
            renderKategorie();
            break;
        case 'regulamin':
            renderRegulamin();
            break;
        case 'listy':
            renderHistoria();
            break;
        case 'rozrywka':
            renderCytaty();
            break;
        case 'towarzyskie':
            renderTowarzyskie();
            break;
        case 'pogoda':
            renderPogoda();
            break;
        case 'wrozby':
            renderWrozby();
            break;
        case 'tvp':
            window.location.href = 'pages/tvp.html';
            break;
    }
}

// Keyboard handling
document.addEventListener('keydown', (e) => {
    if (!contentLoaded) return;
    
    if (currentView === 'splash') {
        currentView = 'menu';
        render();
        return;
    }
    
    if (currentView === 'menu') {
        if (e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) {
            e.preventDefault();
            menuIdx = (menuIdx + 1) % CONTENT.navigation.length;
            render();
        } else if (e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) {
            e.preventDefault();
            menuIdx = (menuIdx - 1 + CONTENT.navigation.length) % CONTENT.navigation.length;
            render();
        } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const selected = CONTENT.navigation[menuIdx];
            currentView = selected.nav;
            if (selected.nav === 'gielda') {
                currentView = 'kategorie';
            }
            render();
        } else if (e.key === 'q' || e.key === 'Q') {
            if (confirm('Czy na pewno chcesz wyjść?')) {
                window.close();
            }
        }
    } else if (currentView === 'kategorie') {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            kategoriaIdx = (kategoriaIdx + 1) % CONTENT.kategorieOrder.length;
            render();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            kategoriaIdx = (kategoriaIdx - 1 + CONTENT.kategorieOrder.length) % CONTENT.kategorieOrder.length;
            render();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            selectedKategoriaKey = CONTENT.kategorieOrder[kategoriaIdx];
            // TODO: render ogloszenia list
            alert('Lista ogłoszeń — coming soon!');
        } else if (e.key === 'Escape') {
            e.preventDefault();
            currentView = 'menu';
            render();
        }
    } else {
        if (e.key === 'Escape') {
            e.preventDefault();
            currentView = 'menu';
            menuIdx = 0;
            render();
        } else if (e.key === 'Enter' && currentView === 'wrozby') {
            e.preventDefault();
            render();
        } else if (e.key === 'q' || e.key === 'Q') {
            if (confirm('Czy na pewno chcesz wyjść?')) {
                window.close();
            }
        }
    }
});

// Ticker animation
function updateTicker() {
    tickerPos++;
    if (tickerPos > 300) {
        tickerPos = 0;
        tickerIndex = (tickerIndex + 1) % CONTENT.ticker.length;
    }
    if (currentView === 'menu' || currentView === 'splash') {
        render();
    }
}

// Blink animation
function updateBlink() {
    blinkState = !blinkState;
    if (currentView === 'splash') {
        render();
    }
}

// Initialize
let contentLoaded = false;

// Load BLOKHAUZNET logo overlay
async function loadLogoOverlay() {
    try {
        const response = await fetch('art/blogo.txt');
        const logoText = await response.text();
        const logoOverlay = document.getElementById('logo-overlay');
        if (logoOverlay) {
            logoOverlay.textContent = logoText;
        }
    } catch (err) {
        console.warn('Could not load logo overlay:', err);
    }
}

loadContent().then(() => {
    contentLoaded = true;
    loadLogoOverlay();
    renderSplash();
    setInterval(updateTicker, 100);
    setInterval(updateBlink, 500);
}).catch(err => {
    console.error('Failed to load content:', err);
    content.innerHTML = c('BŁĄD ŁADOWANIA\n\nSprawdź konsolę (F12).', 'c-danger');
});
