// --- ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ---

let scene, renderer, camera;

// Игровые объекты
let playerBall; // Меш (шарик)
let playerBoundingBox; // Для коллизий

// Препятствия
const obstacles = [];
const obstacleMeshes = [];

// Физика игры
let velocity = { x: 0, y: 0.01, z: 0 }; // Начальная скорость и гравитация
const friction = 0.98; // Трение

// Управление
const keysPressed = {};

// Ускорение
let speedBoostActive = false;
let boostTimer = null;

// --- ИНИЦИАЛИЗАЦИЯ ---

function init() {
    // Создаем сцену
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // Светло-голубой фон

    // Создаем рендерер (отрисовщик)
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    
    // Добавляем рендер в HTML
    const container = document.createElement('div');
    container.id = 'canvas-container';
    document.body.appendChild(container);
    container.appendChild(renderer.domElement);

    // Создаем камеру (от третьего лица)
    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    
    // Позиция камеры за игроком
    camera.position.set(15, 10, 15);
    camera.lookAt(0, 0, 0);

    // --- Лампы ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6); // Свет для всей сцены
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.4);
    directionalLight.position.set(10, 20, 5).normalize();
    scene.add(directionalLight);

    // --- Создание игрока (шарика) ---
    const ballGeometry = new THREE.SphereGeometry(1, 32, 16); // Радиус 1
    const ballMaterial = new THREE.MeshStandardMaterial({ color: 0x00ff00 }); // Зеленый цвет
    playerBall = new THREE.Mesh(ballGeometry, ballMaterial);
    
    // Позиция игрока на начальной точке
    playerBall.position.set(0, 1, -10); 
    scene.add(playerBall);

    // --- Создание препятствий ---
    createObstacles();

    // --- События управления ---
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // --- Обработчик resize ---
    window.addEventListener('resize', onWindowResize, false);
}

// --- ФУНКЦИИ ---

function createObstacles() {
    // Бочки
    for (let i = 0; i < 5; i++) {
        const barrelGeometry = new THREE.CylinderGeometry(1.2, 1.2, 3, 16); // Ширина > радиуса шара для удобной коллизии
        const barrelMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 }); // Коричневый цвет
        const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
        
        // Позиция бочки
        barrel.position.set(
            (Math.random() - 0.5) * 20,
            1.5,
            -(10 + i * 8)
        );
        scene.add(barrel);

        obstacles.push({
            mesh: barrel,
            boundingBox: new THREE.Box3().setFromObject(barrel),
            type: 'barrel'
        });
    }

    // Деревья
    for (let i = 0; i < 4; i++) {
        const treeGeometry = new THREE.BoxGeometry(2, 5, 2);
        const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x228B22 }); // Зелёный цвет
        const tree = new THREE.Mesh(treeGeometry, treeMaterial);

        tree.position.set(
            (Math.random() - 0.5) * 20,
            2.5,
            -(10 + i * 9)
        );
        scene.add(tree);

        obstacles.push({
            mesh: tree,
            boundingBox: new THREE.Box3().setFromObject(tree),
            type: 'tree'
        });
    }
}

function handleKeyDown(event) {
    keysPressed[event.key.toLowerCase()] = true;
    
    // Управление ускорением (например, Shift)
    if (event.key === 'Shift') {
        activateSpeedBoost();
    }
}

function handleKeyUp(event) {
    delete keysPressed[event.key.toLowerCase()];
    
    // Отключаем ускорение при отпускании клавиши
    if (event.key === 'Shift') {
        deactivateSpeedBoost();
    }
}

// --- Физика и игровой цикл ---

function updatePhysics() {
    const speedMultiplier = speedBoostActive ? 2 : 1;

    // Применяем гравитацию
    velocity.y += 0.01 * speedMultiplier; 

    // Управление по WASD
    if (keysPressed['w']) {
        velocity.z -= 0.15 * speedMultiplier;
    }
    if (keysPressed['s']) {
        velocity.z += 0.15 * speedMultiplier;
    }
    if (keysPressed['a']) {
        velocity.x -= 0.15 * speedMultiplier;
    }
    if (keysPressed['d']) {
        velocity.x += 0.15 * speedMultiplier;
    }

    // Применяем трение
    velocity.x *= friction;
    velocity.z *= friction;

    // Обновляем позицию игрока
    playerBall.position.x += velocity.x;
    playerBall.position.y = Math.max(1, playerBall.position.y + velocity.y); // Ограничиваем падение
    playerBall.position.z += velocity.z;

    // --- Проверка коллизий ---
    checkCollisions();

    // --- Обновляем камеру ---
    camera.position.x = -playerBall.position.x;
    camera.position.z = 15; 
    camera.lookAt(playerBall.position);
}

function checkCollisions() {
    playerBoundingBox.setFromObject(playerBall);

    for (const obstacle of obstacles) {
        if (playerBoundingBox.intersectsBox(obstacle.boundingBox)) {
            console.log('Кollision!');
            // Можно добавить логику проигрыша или сброса позиции
            alert('Вы столкнулись с препятствием! Попробуйте снова.');
            resetPlayer();
            break;
        }
    }
}

function activateSpeedBoost() {
    if (!speedBoostActive) {
        speedBoostActive = true;
        console.log("Ускорение включено!");
        
        // Устанавливаем таймер на 3 секунды
        boostTimer = setTimeout(() => {
            deactivateSpeedBoost();
        }, 3000);
    }
}

function deactivateSpeedBoost() {
    if (speedBoostActive) {
        speedBoostActive = false;
        console.log("Ускорение выключено.");
        
        // Очищаем таймер, если он был установлен
        clearTimeout(boostTimer);
    }
}

// --- Рендеринг и запуск ---

function animate() {
    requestAnimationFrame(animate);

    updatePhysics();

    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function resetPlayer() {
    playerBall.position.set(0, 1, -10);
    velocity.x = 0;
    velocity.y = 0.01;
    velocity.z = 0;
}

// --- Запуск ---
init();
animate();

