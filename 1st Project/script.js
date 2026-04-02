const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const gameOverEl = document.getElementById('gameOver');
const restartBtn = document.getElementById('restartBtn');
const shootBtn = document.getElementById('shootBtn');
const joystickZone = document.getElementById('joystick-zone');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let player;
let projectiles = [];
let enemies = [];
let score = 0;
let animationId;
let gameActive = true;
let spawnInterval;

// Movement speeds and state 
const PLAYER_SPEED = 7; // Slightly faster for up/down/left/right
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false
};

// State for mobile joystick
let joystickVector = { x: 0, y: 0 };

class Player {
    constructor(x, y, radius, color) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.closePath();
    }
    
    update() {
        // 1. Keyboard movement (Arrow Keys)
        if (keys.ArrowLeft) this.x -= PLAYER_SPEED;
        if (keys.ArrowRight) this.x += PLAYER_SPEED;
        if (keys.ArrowUp) this.y -= PLAYER_SPEED;
        if (keys.ArrowDown) this.y += PLAYER_SPEED;

        // 2. Virtual Joystick movement overrides keyboard if used
        if (joystickVector.x !== 0 || joystickVector.y !== 0) {
            this.x += joystickVector.x * PLAYER_SPEED;
            this.y += joystickVector.y * PLAYER_SPEED;
        }
        
        // Ensure player stays within screen canvas boundaries so they don't fly off
        if (this.x < this.radius) this.x = this.radius;
        if (this.x > canvas.width - this.radius) this.x = canvas.width - this.radius;
        if (this.y < this.radius) this.y = this.radius;
        if (this.y > canvas.height - this.radius) this.y = canvas.height - this.radius;
        
        this.draw();
    }
}

class Projectile {
    constructor(x, y, radius, color, velocity) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
        this.velocity = velocity;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.closePath();
    }

    update() {
        this.draw();
        this.x += this.velocity.x;
        this.y += this.velocity.y;
    }
}

class Enemy {
    constructor(x, y, radius, color, velocity) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
        this.velocity = velocity;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 20;
        ctx.fill();
        ctx.closePath();
    }

    update() {
        this.draw();
        this.x += this.velocity.x;
        this.y += this.velocity.y;
    }
}

function init() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    player = new Player(canvas.width / 2, canvas.height - 100, 25, '#0096ff'); 
    projectiles = [];
    enemies = [];
    score = 0;
    scoreEl.innerHTML = 'Score: ' + score;
    gameActive = true;
    gameOverEl.style.display = 'none';
    clearInterval(spawnInterval);
    spawnEnemies();
    animate();
}

function spawnEnemies() {
    spawnInterval = setInterval(() => {
        const radius = Math.random() * (35 - 15) + 15;
        let x = Math.random() * (canvas.width - radius * 2) + radius;
        let y = -radius;
        const color = '#ff4d4d'; 
        const velocity = {
            x: (Math.random() - 0.5) * 1.5,
            y: Math.random() * 2 + 1.5 + (score * 0.02)
        };
        enemies.push(new Enemy(x, y, radius, color, velocity));
    }, 1000);
}

function animate() {
    if (!gameActive) return;
    animationId = requestAnimationFrame(animate);
    
    // Slight transparency clear to make trail effects
    ctx.shadowBlur = 0; 
    ctx.fillStyle = 'rgba(26, 26, 26, 0.4)'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    player.update();

    projectiles.forEach((projectile, index) => {
        projectile.update();
        if (projectile.x - projectile.radius < 0 ||
            projectile.x + projectile.radius > canvas.width ||
            projectile.y + projectile.radius < 0 ||
            projectile.y - projectile.radius > canvas.height) {
            setTimeout(() => {
                projectiles.splice(index, 1);
            }, 0);
        }
    });

    enemies.forEach((enemy, index) => {
        enemy.update();

        // Check if player touched enemy
        const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
        if (distToPlayer - enemy.radius - player.radius < 1) {
            cancelAnimationFrame(animationId);
            gameActive = false;
            ctx.shadowBlur = 0;
            gameOverEl.style.display = 'block';
        }

        // Check if projectile touched enemy
        projectiles.forEach((projectile, projectileIndex) => {
            const dist = Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y);
            if (dist - enemy.radius - projectile.radius < 1) {
                setTimeout(() => {
                    enemies.splice(index, 1);
                    projectiles.splice(projectileIndex, 1);
                    score += 10;
                    scoreEl.innerHTML = 'Score: ' + score;
                }, 0);
            }
        });
        
        // Wipe offscreen entities
        if (enemy.y > canvas.height + enemy.radius) {
            setTimeout(() => {
                enemies.splice(index, 1);
            }, 0);
        }
    });
}

function shoot() {
    if (!gameActive) return;
    const velocity = {
        x: 0,
        y: -12 
    };
    projectiles.push(new Projectile(player.x, player.y - player.radius, 6, '#ffd700', velocity));
}

// ------------------------------------
// KEYBOARD & MOUSE CONTROLS (PC)
// ------------------------------------
window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowUp') keys.ArrowUp = true;
    if (e.code === 'ArrowDown') keys.ArrowDown = true;
    if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
    if (e.code === 'ArrowRight') keys.ArrowRight = true;
    
    // Shoot using spacebar as accessibility option
    if (e.code === 'Space' && gameActive) {
        e.preventDefault();
        shoot();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowUp') keys.ArrowUp = false;
    if (e.code === 'ArrowDown') keys.ArrowDown = false;
    if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
    if (e.code === 'ArrowRight') keys.ArrowRight = false;
});

window.addEventListener('mousedown', (e) => {
    // Only shoot if clicking outside UI elements, exclusively with Left Click
    if (e.target.id === 'shootBtn' || e.target.id === 'restartBtn') return;
    if (gameActive && e.button === 0) shoot(); 
});


// ------------------------------------
// TOUCH CONTROLS WITH JOYSTICK (PHONE)
// ------------------------------------
setTimeout(() => {
    // We only initialize Joystick if we are on a device that doesn't hide it
    if (window.nipplejs && window.getComputedStyle(joystickZone).display !== 'none') {
        const manager = nipplejs.create({
            zone: joystickZone,
            mode: 'static',
            position: { left: '50%', top: '50%' }, // Center of the zone element
            color: 'white',
            size: 100
        });

        manager.on('move', (evt, data) => {
            if (data && data.vector) {
                // IMPORTANT: nipplejs vector Y is positive towards TOP of screen.
                // HTML Canvas Y is positive towards BOTTOM of screen. 
                // So we invert the Y vector for logic math to remain correct!
                joystickVector.x = data.vector.x;
                joystickVector.y = -data.vector.y; 
            }
        });

        manager.on('end', () => {
            joystickVector.x = 0;
            joystickVector.y = 0;
        });
    }
}, 300);

// Phone Shoot Button Event mapping
shootBtn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    if (gameActive) shoot();
});

shootBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameActive) shoot();
}, { passive: false });


// Window adjustments
restartBtn.addEventListener('click', () => {
    init();
});

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

// START
init();
