// Game Configuration
const GAME_CONFIG = {
    canvas: {
        width: 800,
        height: 400
    },
    player: {
        width: 35,
        height: 35,
        jumpHeight: 120,
        jumpSpeed: 15,
        gravity: 0.8,
        flySpeed: 3,
        flyDuration: 5000, // 5 seconds of flying
        doubleJumpSpeed: 20, // Speed for double jump
        doubleJumpWindow: 1000 // 1 second window for double jump
    },
    obstacle: {
        width: 30,
        height: 60,
        speed: 5
    },
    collectible: {
        width: 25,
        height: 25,
        speed: 5
    },
    kite: {
        width: 35,
        height: 25,
        speed: 2,
        spawnInterval: 8000, // Spawn every 8 seconds
        yRange: { min: 200, max: 280 }
    },
    ground: {
        y: 350
    }
};

// Game State
class GameState {
    constructor() {
        this.isRunning = false;
        this.score = 0;
        this.highScore = localStorage.getItem('legoRunnerHighScore') || 0;
        this.gameSpeed = 1;
        this.frameCount = 0;
        this.isFlying = false;
        this.flyStartTime = 0;
        this.flyEndTime = 0;
    }
}

// Player Class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = GAME_CONFIG.player.width;
        this.height = GAME_CONFIG.player.height;
        this.velocityY = 0;
        this.isJumping = false;
        this.canDoubleJump = false;
        this.lastJumpTime = 0;
        this.jumpCount = 0;
        this.color = '#FF6B35';
        this.eyeColor = '#FFFFFF';
        this.pupilColor = '#000000';
        this.originalY = y;
    }

    jump(gameState) {
        if (gameState.isFlying) return; // Can't jump while flying
        
        const currentTime = Date.now();
        
        if (!this.isJumping) {
            // First jump
            this.velocityY = -GAME_CONFIG.player.jumpSpeed;
            this.isJumping = true;
            this.canDoubleJump = true;
            this.lastJumpTime = currentTime;
            this.jumpCount = 1;
        } else if (this.canDoubleJump && (currentTime - this.lastJumpTime) <= GAME_CONFIG.player.doubleJumpWindow) {
            // Double jump within the time window
            this.velocityY = -GAME_CONFIG.player.doubleJumpSpeed;
            this.canDoubleJump = false;
            this.jumpCount = 2;
        }
    }

    update(gameState) {
        if (gameState.isFlying) {
            // Flying mode - gentle floating motion
            this.y = this.originalY - 80 + Math.sin(gameState.frameCount * 0.05) * 10;
            this.velocityY = 0;
        } else {
            // Normal gravity mode
            this.velocityY += GAME_CONFIG.player.gravity;
            this.y += this.velocityY;

            // Ground collision
            if (this.y >= GAME_CONFIG.ground.y - this.height) {
                this.y = GAME_CONFIG.ground.y - this.height;
                this.velocityY = 0;
                this.isJumping = false;
                this.canDoubleJump = false;
                this.jumpCount = 0;
            }
        }
    }

    draw(ctx, gameState) {
        // Draw kite string when flying
        if (gameState.isFlying) {
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2, this.y);
            ctx.lineTo(this.x + this.width / 2, this.y - 100);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Draw rolling ball character
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        const radius = this.width / 2;
        
        // Draw ball shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.arc(centerX + 2, centerY + 2, radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw main ball body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw ball highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(centerX - radius/3, centerY - radius/3, radius/3, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw eyes
        ctx.fillStyle = this.eyeColor;
        ctx.beginPath();
        ctx.arc(centerX - 8, centerY - 5, 4, 0, Math.PI * 2);
        ctx.arc(centerX + 8, centerY - 5, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw pupils
        ctx.fillStyle = this.pupilColor;
        ctx.beginPath();
        ctx.arc(centerX - 8, centerY - 5, 2, 0, Math.PI * 2);
        ctx.arc(centerX + 8, centerY - 5, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw smile
        ctx.strokeStyle = this.pupilColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY + 2, 6, 0, Math.PI);
        ctx.stroke();

        // Draw rolling effect (rotation based on movement)
        if (this.velocityY !== 0 || this.isJumping) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius - 2, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Draw double jump indicator
        if (this.canDoubleJump && this.isJumping) {
            ctx.strokeStyle = '#00FF88';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Draw flying effect
        if (gameState.isFlying) {
            ctx.fillStyle = 'rgba(0, 255, 136, 0.3)';
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius + 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

// Obstacle Class
class Obstacle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = GAME_CONFIG.obstacle.width;
        this.height = GAME_CONFIG.obstacle.height;
        this.speed = GAME_CONFIG.obstacle.speed;
        this.color = '#8B4513';
    }

    update() {
        this.x -= this.speed;
    }

    draw(ctx) {
        // Draw wooden obstacle
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Draw wood grain
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(this.x, this.y + (i + 1) * 20);
            ctx.lineTo(this.x + this.width, this.y + (i + 1) * 20);
            ctx.stroke();
        }
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    isOffScreen() {
        return this.x + this.width < 0;
    }
}

// Collectible Class
class Collectible {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = GAME_CONFIG.collectible.width;
        this.height = GAME_CONFIG.collectible.height;
        this.speed = GAME_CONFIG.collectible.speed;
        this.color = '#FFD700';
        this.collected = false;
        this.rotation = 0;
    }

    update() {
        this.x -= this.speed;
        this.rotation += 0.1;
    }

    draw(ctx) {
        if (this.collected) return;
        
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        
        // Draw golden block
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        // Draw sparkle effect
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-this.width / 2, -this.height / 2);
        ctx.lineTo(-this.width / 2 + 5, -this.height / 2 + 5);
        ctx.moveTo(this.width / 2, -this.height / 2);
        ctx.lineTo(this.width / 2 - 5, -this.height / 2 + 5);
        ctx.stroke();
        
        ctx.restore();
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    isOffScreen() {
        return this.x + this.width < 0;
    }
}

// Kite Class
class Kite {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = GAME_CONFIG.kite.width;
        this.height = GAME_CONFIG.kite.height;
        this.speed = GAME_CONFIG.kite.speed;
        this.color = '#FF6B9D';
        this.stringColor = '#FFD700';
        this.collected = false;
        this.rotation = 0;
        this.stringLength = 80;
    }

    update() {
        this.x -= this.speed;
        this.rotation += 0.02;
        this.stringLength = 80 + Math.sin(this.rotation * 2) * 10;
    }

    draw(ctx) {
        if (this.collected) return;
        
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        
        // Draw kite body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.lineTo(0, this.height / 2);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        // Draw kite border
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw kite tail
        ctx.strokeStyle = this.stringColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, this.height / 2);
        ctx.lineTo(0, this.height / 2 + 20);
        ctx.stroke();
        
        // Draw kite string
        ctx.strokeStyle = this.stringColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(0, this.height / 2 + 20);
        ctx.lineTo(0, this.height / 2 + this.stringLength);
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.restore();
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    isOffScreen() {
        return this.x + this.width < 0;
    }
}

// Game Class
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = new GameState();
        this.player = new Player(100, GAME_CONFIG.ground.y - GAME_CONFIG.player.height);
        this.obstacles = [];
        this.collectibles = [];
        this.kites = [];
        this.lastObstacleTime = 0;
        this.lastCollectibleTime = 0;
        this.lastKiteTime = 0;
        this.obstacleInterval = 2000; // Increased spacing between obstacles
        this.collectibleInterval = 2000;
        
        this.setupEventListeners();
        this.updateHighScoreDisplay();
    }

    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.state.isRunning) {
                e.preventDefault();
                this.player.jump(this.state);
            }
        });

        // Mouse/touch controls
        this.canvas.addEventListener('click', () => {
            if (this.state.isRunning) {
                this.player.jump(this.state);
            }
        });

        // Start button
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });

        // Restart button
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
    }

    startGame() {
        this.state.isRunning = true;
        this.state.score = 0;
        this.state.frameCount = 0;
        this.state.isFlying = false;
        this.state.flyStartTime = 0;
        this.state.flyEndTime = 0;
        this.obstacles = [];
        this.collectibles = [];
        this.kites = [];
        this.player.y = GAME_CONFIG.ground.y - GAME_CONFIG.player.height;
        this.player.velocityY = 0;
        this.player.isJumping = false;
        this.player.canDoubleJump = false;
        this.player.jumpCount = 0;
        
        document.getElementById('startBtn').style.display = 'none';
        document.getElementById('restartBtn').style.display = 'none';
        document.getElementById('gameOver').style.display = 'none';
        
        this.gameLoop();
    }

    restartGame() {
        this.startGame();
    }

    gameLoop() {
        if (!this.state.isRunning) return;

        this.update();
        this.draw();
        this.checkCollisions();
        this.spawnObjects();
        
        this.state.frameCount++;
        requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        this.state.frameCount++;
        
        // Update flying state
        if (this.state.isFlying && Date.now() > this.state.flyEndTime) {
            this.state.isFlying = false;
            this.player.y = GAME_CONFIG.ground.y - GAME_CONFIG.player.height;
        }
        
        this.player.update(this.state);
        
        // Update obstacles
        this.obstacles.forEach(obstacle => obstacle.update());
        this.obstacles = this.obstacles.filter(obstacle => !obstacle.isOffScreen());
        
        // Update collectibles
        this.collectibles.forEach(collectible => collectible.update());
        this.collectibles = this.collectibles.filter(collectible => !collectible.isOffScreen());
        
        // Update kites
        this.kites.forEach(kite => kite.update());
        this.kites = this.kites.filter(kite => !kite.isOffScreen());
        
        // Increase game speed over time
        if (this.state.frameCount % 300 === 0) {
            this.state.gameSpeed += 0.1;
        }
    }

    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw sky gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#98FB98');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw clouds
        this.drawClouds();
        
        // Draw ground
        this.ctx.fillStyle = '#8FBC8F';
        this.ctx.fillRect(0, GAME_CONFIG.ground.y, this.canvas.width, this.canvas.height - GAME_CONFIG.ground.y);
        
        // Draw grass
        this.ctx.fillStyle = '#228B22';
        this.ctx.fillRect(0, GAME_CONFIG.ground.y, this.canvas.width, 10);
        
        // Draw game objects
        this.player.draw(this.ctx, this.state);
        this.obstacles.forEach(obstacle => obstacle.draw(this.ctx));
        this.collectibles.forEach(collectible => collectible.draw(this.ctx));
        this.kites.forEach(kite => kite.draw(this.ctx));
        
        // Draw score on canvas
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.fillText(`Score: ${this.state.score}`, 20, 40);
        
        // Draw flying status
        if (this.state.isFlying) {
            const remainingTime = Math.max(0, (this.state.flyEndTime - Date.now()) / 1000);
            this.ctx.fillStyle = '#00FF88';
            this.ctx.font = 'bold 18px Arial';
            this.ctx.fillText(`FLYING: ${remainingTime.toFixed(1)}s`, 20, 70);
        }
        
        // Draw double jump status
        if (this.player.canDoubleJump && this.player.isJumping) {
            this.ctx.fillStyle = '#00FF88';
            this.ctx.font = 'bold 16px Arial';
            this.ctx.fillText(`DOUBLE JUMP READY!`, 20, 95);
        }
    }

    drawClouds() {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        
        // Cloud 1
        this.ctx.beginPath();
        this.ctx.arc(100, 80, 30, 0, Math.PI * 2);
        this.ctx.arc(130, 80, 25, 0, Math.PI * 2);
        this.ctx.arc(160, 80, 30, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Cloud 2
        this.ctx.beginPath();
        this.ctx.arc(400, 60, 25, 0, Math.PI * 2);
        this.ctx.arc(430, 60, 20, 0, Math.PI * 2);
        this.ctx.arc(460, 60, 25, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Cloud 3
        this.ctx.beginPath();
        this.ctx.arc(700, 90, 20, 0, Math.PI * 2);
        this.ctx.arc(720, 90, 15, 0, Math.PI * 2);
        this.ctx.arc(740, 90, 20, 0, Math.PI * 2);
        this.ctx.fill();
    }

    spawnObjects() {
        const currentTime = Date.now();
        
        // Spawn obstacles
        if (currentTime - this.lastObstacleTime > this.obstacleInterval) {
            this.obstacles.push(new Obstacle(
                this.canvas.width,
                GAME_CONFIG.ground.y - GAME_CONFIG.obstacle.height
            ));
            this.lastObstacleTime = currentTime;
        }
        
        // Spawn collectibles
        if (currentTime - this.lastCollectibleTime > this.collectibleInterval) {
            this.collectibles.push(new Collectible(
                this.canvas.width,
                GAME_CONFIG.ground.y - GAME_CONFIG.collectible.height - 20
            ));
            this.lastCollectibleTime = currentTime;
        }
        
        // Spawn kites
        if (currentTime - this.lastKiteTime > GAME_CONFIG.kite.spawnInterval) {
            const kiteY = Math.random() * 
                (GAME_CONFIG.kite.yRange.max - GAME_CONFIG.kite.yRange.min) + 
                GAME_CONFIG.kite.yRange.min;
            this.kites.push(new Kite(this.canvas.width, kiteY));
            this.lastKiteTime = currentTime;
        }
    }

    checkCollisions() {
        const playerBounds = this.player.getBounds();
        
        // Check obstacle collisions (skip if flying)
        if (!this.state.isFlying) {
            this.obstacles.forEach(obstacle => {
                if (this.checkCollision(playerBounds, obstacle.getBounds())) {
                    this.gameOver();
                }
            });
        }
        
        // Check collectible collisions
        this.collectibles.forEach(collectible => {
            if (!collectible.collected && this.checkCollision(playerBounds, collectible.getBounds())) {
                collectible.collected = true;
                this.state.score += 10;
                this.updateScoreDisplay();
                this.addScoreAnimation();
            }
        });
        
        // Check kite collisions
        this.kites.forEach(kite => {
            if (!kite.collected && this.checkCollision(playerBounds, kite.getBounds())) {
                kite.collected = true;
                this.activateFlyingMode();
            }
        });
    }

    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    gameOver() {
        this.state.isRunning = false;
        
        // Update high score
        if (this.state.score > this.state.highScore) {
            this.state.highScore = this.state.score;
            localStorage.setItem('legoRunnerHighScore', this.state.highScore);
            this.updateHighScoreDisplay();
        }
        
        // Show game over screen
        document.getElementById('finalScore').textContent = this.state.score;
        document.getElementById('gameOver').style.display = 'block';
        document.getElementById('restartBtn').style.display = 'inline-block';
    }

    updateScoreDisplay() {
        document.getElementById('score').textContent = this.state.score;
    }

    updateHighScoreDisplay() {
        document.getElementById('highScore').textContent = this.state.highScore;
    }

    addScoreAnimation() {
        const scoreElement = document.getElementById('score');
        scoreElement.classList.add('score-update');
        setTimeout(() => {
            scoreElement.classList.remove('score-update');
        }, 300);
    }

    activateFlyingMode() {
        this.state.isFlying = true;
        this.state.flyStartTime = Date.now();
        this.state.flyEndTime = Date.now() + GAME_CONFIG.player.flyDuration;
        
        // Add flying effect animation
        this.addFlyingEffect();
    }

    addFlyingEffect() {
        // Create flying particles effect
        for (let i = 0; i < 10; i++) {
            setTimeout(() => {
                if (this.state.isFlying) {
                    this.createFlyingParticle();
                }
            }, i * 100);
        }
    }

    createFlyingParticle() {
        // Simple particle effect for flying
        const particle = document.createElement('div');
        particle.style.position = 'absolute';
        particle.style.left = (this.player.x + Math.random() * 40) + 'px';
        particle.style.top = (this.player.y + Math.random() * 40) + 'px';
        particle.style.width = '4px';
        particle.style.height = '4px';
        particle.style.backgroundColor = '#00FF88';
        particle.style.borderRadius = '50%';
        particle.style.pointerEvents = 'none';
        particle.style.zIndex = '1000';
        
        document.body.appendChild(particle);
        
        // Animate particle
        let opacity = 1;
        const animate = () => {
            opacity -= 0.05;
            particle.style.opacity = opacity;
            particle.style.transform = `translateY(-${(1 - opacity) * 50}px)`;
            
            if (opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                document.body.removeChild(particle);
            }
        };
        animate();
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
