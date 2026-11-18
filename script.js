const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;

window.addEventListener('DOMContentLoaded', () => {
    const deviceGuide = document.getElementById('device-guide');
    const controlHint = document.getElementById('control-hint');
    if (isMobile) {
        deviceGuide.innerText = "📱 Mobile Mode: Swipe Left/Right & Tap to Jump!";
        controlHint.innerText = "👆 Swipe Left / Right • Tap to Jump";
    } else {
        deviceGuide.innerText = "💻 PC Mode: Use Arrow Keys or A/D to move & Spacebar to Jump!";
        controlHint.innerText = "⌨️ Left / Right Arrows to Move • Spacebar to Jump";
    }
});

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTone(freq, type, duration) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

let bgMusicInterval = null;
function startBackgroundMusic() {
    if (bgMusicInterval) clearInterval(bgMusicInterval);
    const melodyNotes = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 440.00, 493.88];
    let noteIdx = 0;
    bgMusicInterval = setInterval(() => {
        if (!isPaused && isGameStarted) {
            playTone(melodyNotes[noteIdx], 'sine', 0.3);
            noteIdx = (noteIdx + 1) % melodyNotes.length;
        }
    }, 400);
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffd166, 1.2);
dirLight.position.set(12, 25, 15);
dirLight.castShadow = true;
scene.add(dirLight);

// Ground & Path
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 500),
    new THREE.MeshStandardMaterial({ color: 0x1a0b2e, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const path = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 500),
    new THREE.MeshStandardMaterial({ color: 0x2b103a, roughness: 0.4 })
);
path.rotation.x = -Math.PI / 2;
path.position.set(0, 0.02, -150);
scene.add(path);

// Lobby Setup
const lobbyGroup = new THREE.Group();
const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x8b5a2b }));
tableTop.position.set(0, 0.8, 5.5);
const cake1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0xff758f }));
cake1.position.set(0, 1.15, 5.5);
const cake2 = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.4, 24), new THREE.MeshStandardMaterial({ color: 0xffd166 }));
cake2.position.set(0, 1.55, 5.5);
lobbyGroup.add(tableTop, cake1, cake2);

for (let i = 0; i < 12; i++) {
    const bx = (Math.random() - 0.5) * 10;
    const bz = 3 + Math.random() * 6;
    const by = 2 + Math.random() * 4;
    const balloon = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 16, 16),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xff0a54 : 0xffd166, roughness: 0.2 })
    );
    balloon.position.set(bx, by, bz);
    lobbyGroup.add(balloon);
}
scene.add(lobbyGroup);

// Real 3D Character (Minu's Avatar)
const playerGroup = new THREE.Group();

const skinMat = new THREE.MeshStandardMaterial({ color: 0xe5a785 });
const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1b22 });
const greenBlouseMat = new THREE.MeshStandardMaterial({ color: 0x1b4332 });
const creamSareeMat = new THREE.MeshStandardMaterial({ color: 0xfdf8e1 });
const banglesMat = new THREE.MeshStandardMaterial({ color: 0x1b4332 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.65, roughness: 0.25 });
const gajraMat = new THREE.MeshStandardMaterial({ color: 0xffffff });

const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 28), skinMat);
head.position.y = 2.45;
head.castShadow = true;
playerGroup.add(head);

const canvas = document.createElement('canvas');
canvas.width = 512;
canvas.height = 512;
const ctx = canvas.getContext('2d');

function drawDefaultFace() {
    ctx.fillStyle = '#e5a785';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#221510';
    ctx.beginPath(); ctx.arc(192, 232, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(320, 232, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9e2a2b';
    ctx.beginPath(); ctx.ellipse(256, 335, 45, 18, 0, 0, Math.PI * 2); ctx.fill();
}
drawDefaultFace();

const faceTexture = new THREE.CanvasTexture(canvas);
const faceMat = new THREE.MeshBasicMaterial({ map: faceTexture });
const facePlane = new THREE.Mesh(
    new THREE.SphereGeometry(0.468, 28, 28, Math.PI * 1.18, Math.PI * 0.64, Math.PI * 0.2, Math.PI * 0.6),
    faceMat
);
facePlane.position.y = 2.45;
playerGroup.add(facePlane);

const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
hairCap.position.y = 2.48;
hairCap.rotation.x = 0.22;
playerGroup.add(hairCap);

const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 16), hairMat);
hairBun.position.set(0, 2.42, 0.43);
playerGroup.add(hairBun);

const gajra = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.085, 12, 24), gajraMat);
gajra.position.set(0, 2.42, 0.39);
playerGroup.add(gajra);

const leftJhumka = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 12), goldMat);
leftJhumka.position.set(-0.47, 2.3, 0);
const rightJhumka = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 12), goldMat);
rightJhumka.position.set(0.47, 2.3, 0);
playerGroup.add(leftJhumka, rightJhumka);

const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 24), goldMat);
necklace.position.set(0, 2.02, -0.05);
necklace.rotation.x = Math.PI / 2.3;
playerGroup.add(necklace);

const blouse = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.65, 18), greenBlouseMat);
blouse.position.y = 1.72;
playerGroup.add(blouse);

const sareeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.56, 1.25, 18), creamSareeMat);
sareeSkirt.position.y = 0.82;
sareeSkirt.castShadow = true;
playerGroup.add(sareeSkirt);

const sareeBorder = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.57, 0.18, 18), goldMat);
sareeBorder.position.y = 0.26;
playerGroup.add(sareeBorder);

const palluSash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.74, 0.43), creamSareeMat);
palluSash.position.set(-0.08, 1.72, 0);
palluSash.rotation.z = 0.45;
playerGroup.add(palluSash);

function createArm(xPos) {
    const armGrp = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.32, 12), greenBlouseMat);
    sleeve.position.y = -0.15;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.45, 12), skinMat);
    forearm.position.y = -0.48;
    const bangles = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.08, 12), banglesMat);
    bangles.position.y = -0.60;
    armGrp.add(sleeve, forearm, bangles);
    armGrp.position.set(xPos, 1.98, 0);
    return armGrp;
}
const leftArm = createArm(-0.4);
const rightArm = createArm(0.4);
playerGroup.add(leftArm, rightArm);

const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.32), goldMat);
leftFoot.position.set(-0.18, 0.08, -0.05);
const rightFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.32), goldMat);
rightFoot.position.set(0.18, 0.08, -0.05);
playerGroup.add(leftFoot, rightFoot);

scene.add(playerGroup);

// Photo Mapping for 100% Face Match[cite: 4]
function applyPhotoToFace(imageSrc) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
        ctx.clearRect(0, 0, 512, 512);
        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = Math.max(0, (img.height - size) * 0.12);
        ctx.drawImage(img, sx, sy, size, size, 0, 0, 512, 512);
        faceTexture.needsUpdate = true;
    };
    img.src = imageSrc;
}

const savedFace = localStorage.getItem('minuAvatarFace');
if (savedFace) {
    applyPhotoToFace(savedFace);
} else {
    applyPhotoToFace('wife.jpg');
}

function handleFaceUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        applyPhotoToFace(dataUrl);
        localStorage.setItem('minuAvatarFace', dataUrl);
        playTone(620, 'sine', 0.15);
    };
    reader.readAsDataURL(file);
}

function resetToDefaultFace() {
    localStorage.removeItem('minuAvatarFace');
    drawDefaultFace();
    faceTexture.needsUpdate = true;
    playTone(440, 'sine', 0.12);
}

function changeOutfit(type, mainHex, accentHex, btnEl) {
    creamSareeMat.color.setHex(mainHex);
    greenBlouseMat.color.setHex(accentHex);
    banglesMat.color.setHex(accentHex);
    playTone(540, 'sine', 0.1);
    document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
}

// Game State & Dynamic World Zones
let heartsPool = [];
let obstaclesPool = [];
let powerupsPool = [];
let score = 0;
let highScore = localStorage.getItem('minuHighScore') || 0;
document.getElementById('highscore-val').innerText = highScore;

let isGameStarted = false;
let isPaused = false;
let walkCycle = 0;
let velocityY = 0;
let isGrounded = true;
let gameSpeed = 0.16;

let hasMagnet = false;
let hasJetpack = false;
let powerupTimer = 0;
let currentZone = '';

function startGame() {
    isGameStarted = true;
    lobbyGroup.visible = false;
    document.getElementById('start-dashboard').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    document.getElementById('control-hint').style.display = 'block';
    startBackgroundMusic();
    resetEndlessRunState();
}

function openLobby() {
    isGameStarted = false;
    lobbyGroup.visible = true;
    document.getElementById('start-dashboard').style.display = 'flex';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('control-hint').style.display = 'none';
    playerGroup.position.set(0, 0, 4.0);
}

function resetEndlessRunState() {
    isPaused = false;
    score = 0;
    gameSpeed = 0.16;
    hasMagnet = false;
    hasJetpack = false;
    currentZone = '';
    document.getElementById('score-val').innerText = score;
    document.getElementById('birthday-modal').style.display = 'none';
    document.getElementById('milestone-popup').style.display = 'none';

    playerGroup.position.set(0, 0, 0);
    playerGroup.rotation.y = 0;
    velocityY = 0;
    isGrounded = true;

    heartsPool.forEach(h => scene.remove(h.mesh));
    obstaclesPool.forEach(o => scene.remove(o.mesh));
    powerupsPool.forEach(p => scene.remove(p.mesh));
    heartsPool = [];
    obstaclesPool = [];
    powerupsPool = [];

    for (let i = 1; i <= 22; i++) {
        spawnEndlessItem(-i * 7);
    }
    updateWorldTheme();
}

// Dynamic Landscape / World Environment Switcher
function updateWorldTheme() {
    const zoneDisplay = document.getElementById('zone-display');
    if (score < 100) {
        if (currentZone !== 'town') {
            currentZone = 'town';
            scene.background = new THREE.Color(0x05051a);
            ground.material.color.setHex(0x0a0a1f);
            path.material.color.setHex(0x151538);
            dirLight.color.setHex(0x00f5d4);
            zoneDisplay.innerText = "🎂 Minu's Birthday Night";
        }
    } else if (score < 250) {
        if (currentZone !== 'desert') {
            currentZone = 'desert';
            scene.background = new THREE.Color(0xffcca7);
            ground.material.color.setHex(0xd4a373);
            path.material.color.setHex(0xfaedcd);
            dirLight.color.setHex(0xffb703);
            zoneDisplay.innerText = "💖 Golden Birthday Sand";
        }
    } else if (score < 400) {
        if (currentZone !== 'hills') {
            currentZone = 'hills';
            scene.background = new THREE.Color(0x8ecae6);
            ground.material.color.setHex(0x52b788);
            path.material.color.setHex(0x2d6a4f);
            dirLight.color.setHex(0xffffff);
            zoneDisplay.innerText = "✨ Eternal Love Sunset";
        }
    } else {
        if (currentZone !== 'sunset') {
            currentZone = 'sunset';
            scene.background = new THREE.Color(0x7209b7);
            ground.material.color.setHex(0x3a0ca3);
            path.material.color.setHex(0x560bad);
            dirLight.color.setHex(0xf72585);
            zoneDisplay.innerText = "🌅 Sunset Sky";
        }
    }
}

function spawnEndlessItem(zPos) {
    const lanes = [-1.6, 0, 1.6];
    const xPos = lanes[Math.floor(Math.random() * lanes.length)];
    const roll = Math.random();

    if (roll < 0.30) {
        const cakeGrp = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0xff758f }));
        base.position.y = 0.3;
        const topLayer = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0xffd166 }));
        topLayer.position.y = 0.7;
        cakeGrp.add(base, topLayer);
        cakeGrp.position.set(xPos, 0, zPos);
        scene.add(cakeGrp);
        obstaclesPool.push({ mesh: cakeGrp, active: true, type: 'cake' });
    } else if (roll < 0.55) {
        const balloonGrp = new THREE.Group();
        const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 16), new THREE.MeshStandardMaterial({ color: 0xff0a54, roughness: 0.2 }));
        bMesh.position.y = 1.2;
        balloonGrp.add(bMesh);
        balloonGrp.position.set(xPos, 0, zPos);
        scene.add(balloonGrp);
        obstaclesPool.push({ mesh: balloonGrp, active: true, type: 'balloon' });
    } else if (roll < 0.65) {
        const pType = Math.random() > 0.5 ? 'magnet' : 'jetpack';
        const pColor = pType === 'magnet' ? 0x00f5d4 : 0x7209b7;
        const pGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
        const pMat = new THREE.MeshStandardMaterial({ color: pColor, emissive: pColor, emissiveIntensity: 0.8 });
        const mesh = new THREE.Mesh(pGeo, pMat);
        mesh.position.set(xPos, 1.2, zPos);
        scene.add(mesh);
        powerupsPool.push({ mesh, active: true, type: pType });
    } else {
        const heartGeo = new THREE.OctahedronGeometry(0.55, 0);
        const heartMat = new THREE.MeshStandardMaterial({ color: 0xff0a54, emissive: 0xff4d6d, emissiveIntensity: 0.7 });
        const mesh = new THREE.Mesh(heartGeo, heartMat);
        mesh.position.set(xPos, 1.3, zPos);
        scene.add(mesh);
        heartsPool.push({ mesh, active: true });
    }
}

function checkMilestones() {
    const popup = document.getElementById('milestone-popup');
    const title = document.getElementById('milestone-title');
    const text = document.getElementById('milestone-text');

    if (score === 100) {
        title.innerText = "🎂 Happy Birthday Minu! 🎂";
        text.innerText = "You are the sweetest part of my life!";
        showPopup(popup);
    } else if (score === 250) {
        title.innerText = "💖 Gorgeous Minu! 💖";
        text.innerText = "May your birthday be filled with endless smiles!";
        showPopup(popup);
    } else if (score === 400) {
        title.innerText = "🌟 Happy Birthday My Love! 🌟";
        text.innerText = "4 years of long distance and my heart beats only for you!";
        showPopup(popup);
    }
}

function showPopup(el) {
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 3500);
}

// Controls
let touchStartX = 0, touchStartY = 0, touchStartTime = 0;
function triggerJump() {
    if (isGrounded && !isPaused && isGameStarted) {
        velocityY = 0.29;
        isGrounded = false;
        playTone(420, 'sine', 0.15);
    }
}

window.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchStartTime = Date.now();
    }
}, { passive: true });

window.addEventListener('touchend', (e) => {
    if (e.changedTouches.length === 1 && !isPaused && isGameStarted) {
        const diffX = e.changedTouches[0].clientX - touchStartX;
        const diffY = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(diffX) < 30 && Math.abs(diffY) < 30 && (Date.now() - touchStartTime) < 250) {
            triggerJump();
        } else if (Math.abs(diffX) > Math.abs(diffY)) {
            playerGroup.position.x = Math.max(-3.2, Math.min(3.2, playerGroup.position.x + (diffX > 0 ? 1.6 : -1.6)));
        }
    }
}, { passive: true });

const keys = { forward: false, backward: false, left: false, right: false };
window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'w') keys.forward = true;
    if (e.key === 'ArrowDown' || e.key === 's') keys.backward = true;
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
    if (e.code === 'Space') triggerJump();
});
window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'w') keys.forward = false;
    if (e.key === 'ArrowDown' || e.key === 's') keys.backward = false;
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
});

// Main Loop
function animate() {
    requestAnimationFrame(animate);

    if (!isGameStarted) {
        scene.background = new THREE.Color(0x1a0b2e);
        playerGroup.position.set(0, 0, 4.0);
        playerGroup.rotation.y += 0.012;
        camera.position.set(0, 2.2, 10.0);
        camera.lookAt(0, 1.4, 4.0);
        renderer.render(scene, camera);
        return;
    }

    if (!isPaused) {
        gameSpeed += 0.00006;
        playerGroup.position.z -= (hasJetpack ? gameSpeed * 1.8 : gameSpeed);

        if (keys.left) playerGroup.position.x -= 0.14;
        if (keys.right) playerGroup.position.x += 0.14;

        if (hasJetpack) {
            playerGroup.position.y = 2.5;
        } else {
            playerGroup.position.y += velocityY;
            if (playerGroup.position.y > 0) velocityY -= 0.015;
            else { playerGroup.position.y = 0; velocityY = 0; isGrounded = true; }
        }

        playerGroup.position.x = Math.max(-3.2, Math.min(3.2, playerGroup.position.x));

        walkCycle += 0.22;
        leftArm.rotation.x = Math.sin(walkCycle) * 0.5;
        rightArm.rotation.x = -Math.sin(walkCycle) * 0.5;

        if (hasMagnet || hasJetpack) {
            powerupTimer--;
            if (powerupTimer <= 0) {
                hasMagnet = false;
                hasJetpack = false;
            }
        }

        // Hearts Loop
        heartsPool.forEach(item => {
            if (item.active) {
                item.mesh.rotation.y += 0.05;

                if (hasMagnet && playerGroup.position.distanceTo(item.mesh.position) < 5.0) {
                    item.mesh.position.x += (playerGroup.position.x - item.mesh.position.x) * 0.1;
                    item.mesh.position.z += (playerGroup.position.z - item.mesh.position.z) * 0.1;
                }

                if (item.mesh.position.z > playerGroup.position.z + 5) {
                    const lanes = [-1.6, 0, 1.6];
                    item.mesh.position.z = playerGroup.position.z - 120 - Math.random() * 20;
                    item.mesh.position.x = lanes[Math.floor(Math.random() * lanes.length)];
                    item.mesh.visible = true;
                }

                if (playerGroup.position.distanceTo(item.mesh.position) < 1.55) {
                    item.mesh.visible = false;
                    item.mesh.position.z = playerGroup.position.z - 120;
                    score += 10;
                    updateWorldTheme();
                    checkMilestones();
                    playTone(660, 'triangle', 0.18);
                    document.getElementById('score-val').innerText = score;
                    if (score > highScore) {
                        highScore = score;
                        localStorage.setItem('minuHighScore', highScore);
                        document.getElementById('highscore-val').innerText = highScore;
                    }
                }
            }
        });

        // Powerups
        powerupsPool.forEach(p => {
            if (p.active) {
                p.mesh.rotation.y += 0.06;
                if (p.mesh.position.z > playerGroup.position.z + 5) {
                    const lanes = [-1.6, 0, 1.6];
                    p.mesh.position.z = playerGroup.position.z - 130 - Math.random() * 30;
                    p.mesh.position.x = lanes[Math.floor(Math.random() * lanes.length)];
                    p.mesh.visible = true;
                }
                if (playerGroup.position.distanceTo(p.mesh.position) < 1.6) {
                    p.mesh.visible = false;
                    p.mesh.position.z = playerGroup.position.z - 130;
                    playTone(880, 'sine', 0.25);
                    if (p.type === 'magnet') {
                        hasMagnet = true;
                        powerupTimer = 300;
                    } else if (p.type === 'jetpack') {
                        hasJetpack = true;
                        powerupTimer = 250;
                    }
                }
            }
        });

        // Obstacles
        obstaclesPool.forEach(obs => {
            if (obs.active) {
                if (obs.mesh.position.z > playerGroup.position.z + 5) {
                    const lanes = [-1.6, 0, 1.6];
                    obs.mesh.position.z = playerGroup.position.z - 125 - Math.random() * 25;
                    obs.mesh.position.x = lanes[Math.floor(Math.random() * lanes.length)];
                }

                const dx = Math.abs(playerGroup.position.x - obs.mesh.position.x);
                const dz = Math.abs(playerGroup.position.z - obs.mesh.position.z);
                
                if (!hasJetpack && dx < 1.25 && dz < 0.6 && playerGroup.position.y < 0.95) {
                    playTone(180, 'sawtooth', 0.25);
                    isPaused = true;
                    document.getElementById('birthday-modal').style.display = 'flex';
                }
            }
        });
    }

    camera.position.x += (playerGroup.position.x * 0.65 - camera.position.x) * 0.1;
    camera.position.y += (playerGroup.position.y + 4.4 - camera.position.y) * 0.1;
    camera.position.z += (playerGroup.position.z + 7.2 - camera.position.z) * 0.1;
    camera.lookAt(playerGroup.position.x, playerGroup.position.y + 1.6, playerGroup.position.z - 3);

    renderer.render(scene, camera);
}

function restartEndlessRun() {
    resetEndlessRunState();
}

animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});