import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const manager = new THREE.LoadingManager();
let camera, scene, renderer, stats, object, loader;
let mixer;
let activeAction;
const actions = {}; // Diccionario para almacenar las 5 animaciones

const timer = new THREE.Timer();
timer.connect(document);

const assets = [
    'Flair',
    'Rumba Dancing',
    'Shuffling',
    'swing dancing',
    'Chicken Dance'
];

init();

function init() {
    const container = document.createElement('div');
    document.body.appendChild(container);

    // --- CONFIGURACIÓN DE CÁMARA ---
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 2000);
    camera.position.set(100, 200, 300);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x051a05);
    scene.fog = new THREE.Fog(0x051a05, 200, 1000);

    // --- ILUMINACIÓN ---
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 5);
    hemiLight.position.set(0, 200, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 5);
    dirLight.position.set(0, 200, 100);
    dirLight.castShadow = true;
    dirLight.shadow.camera.top = 180;
    dirLight.shadow.camera.bottom = -100;
    dirLight.shadow.camera.left = -120;
    dirLight.shadow.camera.right = 120;
    scene.add(dirLight);

    // --- SUELO ---
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2000, 2000), 
        new THREE.MeshPhongMaterial({ color: 0x999999, depthWrite: false })
    );
    mesh.rotation.x = - Math.PI / 2;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const grid = new THREE.GridHelper(2000, 20, 0x00ff66, 0x00ff66);
    grid.material.opacity = 0.2;
    grid.material.transparent = true;
    scene.add(grid);

    // --- CARGA DE ASSETS (MODELO Y ANIMACIONES) ---
    loader = new FBXLoader(manager);
    loadAllAnimations();

    // --- RENDERER ---
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setAnimationLoop(animate);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // --- CONTROLES (Centrados en la altura de 100) ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 100, 0);
    controls.update();

    window.addEventListener('resize', onWindowResize);

    // --- CONTROL DE TECLADO (1-5) ---
    window.addEventListener('keydown', (e) => {
        const keyMap = {
            '1': 'Flair',
            '2': 'Rumba Dancing',
            '3': 'Shuffling',
            '4': 'swing dancing',
            '5': 'Chicken Dance'
        };

       if (keyMap[e.key]) {
        fadeToAction(keyMap[e.key], 0.5);
        
        // --- MOSTRAR NÚMERO EN PANTALLA ---
        const toast = document.getElementById('key-toast');
        toast.innerText = e.key;
        toast.style.display = 'block';
        
        // Desvanecer el número después de 1 segundo
        setTimeout(() => { toast.style.display = 'none'; }, 1000);

        // --- ACTUALIZAR TEXTO DE ANIMACIÓN ACTUAL ---
        document.getElementById('active-name').innerText = keyMap[e.key];
    }
    });

    stats = new Stats();
    container.appendChild(stats.dom);
}

function loadAllAnimations() {
    // 1. Cargar el modelo base con Skin (Flair)
    loader.load('./assets/models/fbx/' + assets[0] + '.fbx', function (group) {
        object = group;
        
        // Mantenemos la escala original (1,1,1) para evitar que sea diminuto
        object.scale.set(1, 1, 1); 
        object.position.set(0, 0, 0);

        object.traverse(child => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        scene.add(object);
        
        // Inicializar el mixer con el objeto base
        mixer = new THREE.AnimationMixer(object);

        // Guardar y reproducir la primera animación
        if (object.animations.length > 0) {
            const firstAction = mixer.clipAction(object.animations[0]);
            actions[assets[0]] = firstAction;
            firstAction.play();
            activeAction = firstAction;
        }

        // 2. Cargar las demás animaciones ("Without Skin") e inyectarlas al mixer
        assets.forEach((name, index) => {
            if (index === 0) return; // Ya cargamos Flair

            loader.load('./assets/models/fbx/' + name + '.fbx', function (animGroup) {
                if (animGroup.animations.length > 0) {
                    const clip = animGroup.animations[0];
                    // El clip de animación se aplica al mixer del objeto principal
                    const action = mixer.clipAction(clip);
                    actions[name] = action;
                }
            });
        });
    });
}

function fadeToAction(name, duration) {
    const nextAction = actions[name];

    if (!nextAction || nextAction === activeAction) return;

    // Preparar la transición suave
    nextAction.reset();
    nextAction.setEffectiveWeight(1);
    nextAction.fadeIn(duration);
    nextAction.play();

    if (activeAction) {
        activeAction.fadeOut(duration);
    }

    activeAction = nextAction;
    console.log("Animación activa: " + name);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    timer.update();
    const delta = timer.getDelta();
    
    if (mixer) {
        mixer.update(delta);
    }

    renderer.render(scene, camera);
    stats.update();
}