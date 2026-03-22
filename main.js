// --- UI Interaction Handling ---
const langBtn = document.getElementById('lang-menu-btn');
const langDropdown = document.getElementById('lang-dropdown');

// Toggle Language Dropdown
if (langBtn) {
    langBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        langDropdown.classList.toggle('show');
    });
}

// Close dropdown when clicking outside
window.addEventListener('click', (e) => {
    if (langBtn && !langBtn.contains(e.target) && !langDropdown.contains(e.target)) {
        langDropdown.classList.remove('show');
    }
});

// Select Language
function selectLanguage(lang) {
    if (typeof changeLanguage === 'function') {
        changeLanguage(lang);
    }
    langDropdown.classList.remove('show');
}

// Tab Switching
document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', function() {
        const parent = this.parentElement;
        parent.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        this.classList.add('active');
    });
});

// Flow Button Switching
document.querySelectorAll('.flow-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.flow-btn').forEach(b => {
            b.classList.remove('active');
            b.classList.remove('active-yellow');
        });
        
        if (this.innerText.toLowerCase().includes('fulfillment') || this.getAttribute('data-i18n') === 'fulfillment') {
            this.classList.add('active-yellow');
        } else {
            this.classList.add('active');
        }
    });
});

// --- Live Map Rendering & Interaction Logic ---
const mapContainer = document.getElementById('live-map-container');
const pointsLayer = document.getElementById('points-layer');
const routesLayer = document.getElementById('routes-layer');

const locations = [
    { id: 'sapporo', name: 'Sapporo', x: 860, y: 180, color: '#4ade80' },
    { id: 'sendai', name: 'Sendai', x: 740, y: 350, color: '#3b82f6' },
    { id: 'tokyo', name: 'Tokyo', x: 670, y: 520, color: '#3b82f6' },
    { id: 'nagoya', name: 'Nagoya', x: 600, y: 580, color: '#3b82f6' },
    { id: 'osaka', name: 'Osaka', x: 550, y: 620, color: '#f87171' },
    { id: 'fukuoka', name: 'Fukuoka', x: 380, y: 680, color: '#3b82f6' }
];

// Map State for Pan & Zoom
let scale = 1;
let translateX = 0;
let translateY = 0;
let isDragging = false;
let startX, startY;

function initMap() {
    if (!pointsLayer) return;
    locations.forEach(loc => addPoint(loc));
    
    // Initial routes from the image core centers
    addRoute('fukuoka', 'osaka');
    addRoute('osaka', 'tokyo');
    addRoute('tokyo', 'sendai');
    addRoute('sendai', 'sapporo');

    setupMapInteractions();
}

function setupMapInteractions() {
    if (!mapContainer) return;

    // Zoom Logic (Wheel)
    mapContainer.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        scale = Math.max(0.5, Math.min(5, scale * delta));
        applyMapTransform();
    }, { passive: false });

    // Pan Logic (Drag)
    mapContainer.addEventListener('mousedown', (e) => {
        isDragging = true;
        mapContainer.style.cursor = 'grabbing';
        startX = e.clientX - translateX;
        startY = e.clientY - translateY;
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        translateX = e.clientX - startX;
        translateY = e.clientY - startY;
        applyMapTransform();
    });

    window.addEventListener('mouseup', () => {
        isDragging = false;
        mapContainer.style.cursor = 'grab';
    });
}

function applyMapTransform() {
    const islands = document.querySelector('.japan-islands');
    const transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    
    // Applying to both the background islands and the interactive layers
    if (islands) islands.setAttribute('transform', transform);
    if (pointsLayer) pointsLayer.setAttribute('transform', transform);
    if (routesLayer) routesLayer.setAttribute('transform', transform);
}

function addPoint(loc) {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "map-marker-svg");
    
    const point = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    point.setAttribute("cx", loc.x);
    point.setAttribute("cy", loc.y);
    point.setAttribute("r", 5);
    point.setAttribute("fill", loc.color);
    point.setAttribute("filter", "url(#glow)");
    
    for(let i=1; i<=2; i++) {
        const pulse = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        pulse.setAttribute("cx", loc.x);
        pulse.setAttribute("cy", loc.y);
        pulse.setAttribute("r", 5);
        pulse.setAttribute("fill", "none");
        pulse.setAttribute("stroke", loc.color);
        pulse.setAttribute("stroke-width", "1.5");
        pulse.innerHTML = `<animate attributeName="r" from="5" to="${15 + i*10}" dur="${1.5 + i*0.5}s" repeatCount="indefinite" />
                           <animate attributeName="opacity" from="0.6" to="0" dur="${1.5 + i*0.5}s" repeatCount="indefinite" />`;
        group.appendChild(pulse);
    }
    
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", loc.x + 18);
    text.setAttribute("y", loc.y + 6);
    text.setAttribute("class", "marker-label-svg");
    text.setAttribute("data-i18n", loc.id);
    text.textContent = loc.name;
    
    group.appendChild(point);
    group.appendChild(text);
    pointsLayer.appendChild(group);
}

function addRoute(fromId, toId) {
    const from = locations.find(l => l.id === fromId);
    const to = locations.find(l => l.id === toId);
    
    if (!from || !to || !routesLayer) return;
    
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", "route-path");
    const midX = (from.x + to.x) / 2;
    const midY = Math.min(from.y, to.y) - 100;
    const d = `M ${from.x} ${from.y} Q ${midX} ${midY}, ${to.x} ${to.y}`;
    path.setAttribute("d", d);
    path.setAttribute("stroke", "url(#grad-line)");
    routesLayer.appendChild(path);
}

function simulateNewRoute() {
    const rFrom = locations[Math.floor(Math.random() * locations.length)];
    const rTo = locations[Math.floor(Math.random() * locations.length)];
    if(rFrom.id !== rTo.id) addRoute(rFrom.id, rTo.id);
}

// Initial setup
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    window.selectLanguage = selectLanguage;
    window.simulateNewRoute = simulateNewRoute;
    
    if (typeof changeLanguage === 'function') {
        const savedLang = localStorage.getItem('preferred_lang') || 'en';
        changeLanguage(savedLang);
    }
});
