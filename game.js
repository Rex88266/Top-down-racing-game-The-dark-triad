const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const destinations = [
    "GÖTEBÖRG", "HOG RIDAAAA", "OHIO", "GOBLINSVILLE",
    "PENGUIN LAND", "TAX EVASION", "NOOT NOOT CITY",
    "LASAGNA CITY", "BACKROOMS", "BANANA REPUBLIC",
    "STENSTÖRP", "STEFANS HUS", "SKÖVDE", "BILTEMA"
];

let items = []; // Alla palmer, skyltar och hinder
let timer = 0;
let roadOffset = 0;

// Spelarens status
let liv = 3;
let poang = 0;
let dod = false;
let invulnerableUntil = 0;

// Bilen
const car = { x: window.innerWidth / 2, w: 50, h: 85, speed: 7 };
const keys = {};

// UI-element
const livText = document.getElementById("liv");
const poangText = document.getElementById("poang-horn");
const slutPoangText = document.getElementById("slutpoang");
const dodSkarm = document.getElementById("dodskarm");
const restartBtn = document.getElementById("spelaIgen");

// Starta om med Enter eller R när man är död
window.addEventListener("keydown", (e) => {
    if (dod && (e.key === "Enter" || e.key.toLowerCase() === "r")) {
        location.reload();
    }
});

if (restartBtn) restartBtn.onclick = () => location.reload();

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.onresize = resize;
resize();

// Tangentbord
window.onkeydown = (e) => (keys[e.key.toLowerCase()] = true);
window.onkeyup = (e) => (keys[e.key.toLowerCase()] = false);

function drawBackgroundAndRoad() {
    // Himmel
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, "#29245c");
    sky.addColorStop(0.5, "#bd638d");
    sky.addColorStop(1, "#ffb17a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Väg (mitten 60% av skärmen)
    const roadX = canvas.width * 0.2;
    const roadW = canvas.width * 0.6;
    ctx.fillStyle = "#3b3d54";
    ctx.fillRect(roadX, 0, roadW, canvas.height);

    // Vita linjer
    ctx.fillStyle = "white";
    ctx.fillRect(roadX, 0, 5, canvas.height);
    ctx.fillRect(roadX + roadW - 5, 0, 5, canvas.height);

    for (let y = roadOffset - 100; y < canvas.height; y += 100) {
        ctx.fillRect(canvas.width / 2 - 4, y, 8, 45);
    }
    roadOffset = (roadOffset + 6) % 100;
}

function drawPalm(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Stam
    ctx.fillStyle = "#cdb58a";
    ctx.fillRect(-6, 0, 12, 110);

    // Blad
    ctx.fillStyle = "#a5df8c";
    [-140, -100, -60, -20, 20].forEach((deg) => {
        ctx.save();
        ctx.rotate((deg * Math.PI) / 180);
        ctx.beginPath();
        ctx.ellipse(30, 0, 35, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    ctx.restore();
}

function drawSign(x, y, scale, text) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.font = "bold 12px Arial";
    const w = Math.max(85, ctx.measureText(text).width + 20);

    ctx.fillStyle = "#b7a987";
    ctx.fillRect(-2, 8, 4, 30); // Stolpe

    ctx.fillStyle = "#246447";
    ctx.fillRect(-w / 2, -12, w, 26); // Skylt

    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.fillText(text, 0, 5);

    ctx.restore();
}

function drawObstacle(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Orange trafikkon
    ctx.fillStyle = "#ff6b1a";
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(15, 12);
    ctx.lineTo(-15, 12);
    ctx.closePath();
    ctx.fill();

    // Vit rand
    ctx.fillStyle = "white";
    ctx.fillRect(-7, -4, 14, 5);

    ctx.restore();
}

function drawCar() {
    // Blinka under 3 sekunders i-frames
    if (Date.now() < invulnerableUntil && Math.floor(Date.now() / 100) % 2 === 0) {
        return;
    }

    const y = canvas.height - 120;
    ctx.save();
    ctx.translate(car.x, y);

    // Bilkaross
    ctx.fillStyle = "#ff2a6d";
    ctx.fillRect(-car.w / 2, -car.h / 2, car.w, car.h);

    // Vindruta
    ctx.fillStyle = "#05d9e8";
    ctx.fillRect(-car.w / 2 + 6, -car.h / 2 + 16, car.w - 12, 20);

    // Bakruta
    ctx.fillRect(-car.w / 2 + 8, car.h / 2 - 22, car.w - 16, 12);

    ctx.restore();
}

function spawnItems() {
    // Skapa dekoration vid sidan av vägen
    const side = Math.random() < 0.5 ? "left" : "right";
    const isSign = Math.random() < 0.3;
    const text = "➜ " + destinations[Math.floor(Math.random() * destinations.length)];
    items.push({ kind: isSign ? "sign" : "palm", side, text, depth: 0.02 });

    // Skapa hinder på vägen ibland
    if (Math.random() < 0.6) {
        const roadRatio = 0.25 + Math.random() * 0.5;
        items.push({ kind: "obstacle", roadRatio, depth: 0.02 });
    }
}

function kollision() {
    if (dod || Date.now() < invulnerableUntil) return;

    liv--;
    invulnerableUntil = Date.now() + 3000; // 3 sekunders i-frames
    if (livText) livText.textContent = "Liv: " + liv;

    if (liv <= 0) {
        dod = true;
        if (slutPoangText) slutPoangText.textContent = poang;
        if (dodSkarm) dodSkarm.style.display = "block";
    }
}

function updateAndDraw() {
    if (dod) return;

    // 1 poäng per frame
    poang++;
    if (poangText) poangText.textContent = "Poäng: " + poang;

    drawBackgroundAndRoad();

    // Skapa nya objekt med jämna mellanrum
    if (++timer > 40) {
        spawnItems();
        timer = 0;
    }

    // Sortera och rita alla objekt
    items.sort((a, b) => a.depth - b.depth);
    const carY = canvas.height - 120;

    items = items.filter((item) => {
        item.depth += 0.006;
        if (item.depth > 1.15) return false;

        const y = canvas.height * (-0.05 + item.depth);
        const scale = 0.2 + item.depth * 1.4;

        if (item.kind === "obstacle") {
            const x = canvas.width * item.roadRatio;
            drawObstacle(x, y, scale);

            // Enkel kollisionskontroll
            const hitX = Math.abs(car.x - x) < car.w / 2 + 10 * scale;
            const hitY = Math.abs(carY - y) < car.h / 2 + 10 * scale;
            if (hitX && hitY) kollision();
        } else {
            const x = item.side === "left"
                ? canvas.width * (0.2 - item.depth * 0.1)
                : canvas.width * (0.8 + item.depth * 0.1);

            if (item.kind === "palm") drawPalm(x, y, scale);
            else drawSign(x, y, scale, item.text);
        }

        return true;
    });

    // Styr bilen
    if (keys["arrowleft"] || keys["a"]) car.x -= car.speed;
    if (keys["arrowright"] || keys["d"]) car.x += car.speed;

    // Håll bilen innanför vägens kanter
    const minX = canvas.width * 0.2 + car.w / 2;
    const maxX = canvas.width * 0.8 - car.w / 2;
    car.x = Math.max(minX, Math.min(maxX, car.x));

    drawCar();
    requestAnimationFrame(updateAndDraw);
}

// Starta spelet
if (livText) livText.textContent = "Liv: " + liv;
updateAndDraw();
