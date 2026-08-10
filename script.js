const canvas = document.getElementById('artCanvas');
const ctx = canvas.getContext('2d');
let width, height;

// Controls
const algorithmSelect = document.getElementById('algorithm');
const paletteSelect = document.getElementById('palette');
const particleCountInput = document.getElementById('particleCount');
const speedInput = document.getElementById('speed');
const btnGenerate = document.getElementById('btnGenerate');
const btnDownload = document.getElementById('btnDownload');
const btnFullscreen = document.getElementById('btnFullscreen');
const fpsCounter = document.getElementById('fpsCounter');

// State
let animationId;
let lastTime = 0;
let frames = 0;
let particles = [];
let time = 0;

// Palettes
const palettes = {
    sunset: ['#ff7b54', '#ffb26b', '#ffd56b', '#939b62', '#e56997'],
    ocean: ['#00b4d8', '#0077b6', '#03045e', '#90e0ef', '#caf0f8'],
    neon: ['#ff00ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000'],
    pastel: ['#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff'],
    monochrome: ['#ffffff', '#cccccc', '#999999', '#666666', '#333333']
};

let resizeTimeout;
function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(generateArt, 150);
}

window.addEventListener('resize', resize);

function getRandomColor(palette) {
    const colors = palettes[palette];
    return colors[Math.floor(Math.random() * colors.length)];
}

// Noise for flow field
function noise(x, y) {
    return Math.sin(x * 0.1) * Math.cos(y * 0.1) * Math.PI * 2;
}

class Particle {
    constructor(x, y, palette) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.color = getRandomColor(palette);
        this.size = Math.random() * 2 + 1;
        this.speed = (Math.random() * 2 + 1) * (speedInput.value / 50);
        this.life = Math.random() * 100;
    }
    
    updateFlowField() {
        let angle = noise(this.x * 0.01, this.y * 0.01 + time * 0.01);
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.x += this.vx;
        this.y += this.vy;
        
        if (this.x < 0 || this.x > width || this.y < 0 || this.y > height || this.life-- < 0) {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.life = Math.random() * 100;
            this.speed = (Math.random() * 2 + 1) * (speedInput.value / 50);
        }
    }
    
    updateGalaxy() {
        let dx = width/2 - this.x;
        let dy = height/2 - this.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        let angle = Math.atan2(dy, dx) + (speedInput.value / 1000);
        
        this.x = width/2 - Math.cos(angle) * dist;
        this.y = height/2 - Math.sin(angle) * dist;
        
        this.x += (Math.random() - 0.5) * 2;
        this.y += (Math.random() - 0.5) * 2;
        
        if (this.x < -width || this.x > width * 2 || this.y < -height || this.y > height * 2) {
            this.x = width/2;
            this.y = height/2;
        }
    }
    
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function initParticles(palette) {
    particles = [];
    let count = particleCountInput.value;
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(Math.random() * width, Math.random() * height, palette));
    }
}

function drawFractalTree(x, y, length, angle, depth, palette, colors) {
    if (depth === 0) return;
    
    let x2 = x + Math.cos(angle) * length;
    let y2 = y + Math.sin(angle) * length;
    
    ctx.strokeStyle = colors[depth % colors.length];
    ctx.lineWidth = depth * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    
    let newLength = length * 0.7;
    let angleOffset = (Math.random() * 0.5 + 0.1) * (speedInput.value / 50);
    
    drawFractalTree(x2, y2, newLength, angle - angleOffset, depth - 1, palette, colors);
    drawFractalTree(x2, y2, newLength, angle + angleOffset, depth - 1, palette, colors);
}

function generateArt() {
    cancelAnimationFrame(animationId);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);
    time = 0;
    frames = 0;
    lastTime = performance.now();
    
    const algo = algorithmSelect.value;
    const palette = paletteSelect.value;
    
    if (algo === 'fractalTree' || algo === 'geometric' || algo === 'wave') {
        particles = []; // Prevent memory leak by clearing unused particles
    }
    
    if (algo === 'fractalTree' || algo === 'geometric') {
        fpsCounter.innerText = 'FPS: --';
    }
    
    if (algo === 'flowField' || algo === 'particleGalaxy') {
        initParticles(palette);
        animate();
    } else if (algo === 'fractalTree') {
        let colors = palettes[palette];
        drawFractalTree(width/2, height, height * 0.25, -Math.PI/2, 10, palette, colors);
    } else if (algo === 'geometric') {
        drawGeometric(palette);
    } else if (algo === 'wave') {
        animateWave();
    }
}

function drawGeometric(palette) {
    const colors = palettes[palette];
    const size = 50 * (100 / speedInput.value);
    
    for (let x = 0; x < width; x += size) {
        for (let y = 0; y < height; y += size) {
            ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
            ctx.beginPath();
            if (Math.random() > 0.5) {
                ctx.moveTo(x, y);
                ctx.lineTo(x + size, y + size);
                ctx.lineTo(x, y + size);
            } else {
                ctx.moveTo(x + size, y);
                ctx.lineTo(x, y + size);
                ctx.lineTo(x + size, y + size);
            }
            ctx.fill();
        }
    }
}

let waveOffset = 0;
function drawWave(palette) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
    ctx.fillRect(0, 0, width, height);
    
    const colors = palettes[palette];
    ctx.lineWidth = 2;
    
    for(let i=0; i<5; i++) {
        ctx.strokeStyle = colors[i % colors.length];
        ctx.beginPath();
        for(let x=0; x<width; x+=5) {
            let y = height/2 + Math.sin(x * 0.01 + waveOffset + i) * 100 * Math.sin(waveOffset * 0.5);
            if(x===0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    waveOffset += (speedInput.value / 1000);
}

function animateWave() {
    if (algorithmSelect.value !== 'wave') return;
    drawWave(paletteSelect.value);
    updateFPS();
    animationId = requestAnimationFrame(animateWave);
}

function animate() {
    const algo = algorithmSelect.value;
    if (algo !== 'flowField' && algo !== 'particleGalaxy') return;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.05)';
    ctx.fillRect(0, 0, width, height);
    
    particles.forEach(p => {
        if (algo === 'flowField') p.updateFlowField();
        else if (algo === 'particleGalaxy') p.updateGalaxy();
        p.draw(ctx);
    });
    
    time++;
    updateFPS();
    animationId = requestAnimationFrame(animate);
}

function updateFPS() {
    const now = performance.now();
    frames++;
    if (now >= lastTime + 1000) {
        fpsCounter.innerText = `FPS: ${frames}`;
        frames = 0;
        lastTime = now;
    }
}

// Event Listeners
btnGenerate.addEventListener('click', () => {
    btnGenerate.style.transform = 'scale(0.95)';
    setTimeout(() => btnGenerate.style.transform = 'scale(1)', 100);
    generateArt();
});

algorithmSelect.addEventListener('change', generateArt);
paletteSelect.addEventListener('change', generateArt);
particleCountInput.addEventListener('change', generateArt);
speedInput.addEventListener('change', generateArt);

btnDownload.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `art-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
});

btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.log(`Error attempting to enable fullscreen: ${err.message}`);
        });
    } else {
        document.exitFullscreen();
    }
});

// Initialize
width = canvas.width = window.innerWidth;
height = canvas.height = window.innerHeight;
generateArt();
