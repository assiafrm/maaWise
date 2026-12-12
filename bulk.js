const SECTORS = {
    'Industry':     ['Cooling', 'Industrial washing', 'Technical processes'],
    'Agriculture':  ['Irrigation', 'Livestock watering', 'Greenhouses'],
    'Construction': ['Concrete mixing', 'Dust control', 'Site cleaning'],
    'Services':     ['Street washing', 'Green spaces', 'Car washing']
};

const WATER_TYPES = [
    { id: 'recycled', label: 'Treated wastewater (Recycled)', savesDrinkingWater: true },
    { id: 'potable',  label: 'Potable water',                 savesDrinkingWater: false }
];

const WILAYAS = {
    'Algiers': [
        { name: 'Bab Ezzouar', lat: 36.7253, lng: 3.1830 },
        { name: 'Oued Smar',   lat: 36.7124, lng: 3.1553 },
        { name: 'Dar El Beida', lat: 36.7120, lng: 3.2120 },
        { name: 'El Harrach',  lat: 36.7167, lng: 3.1333 },
        { name: 'Bab El Oued', lat: 36.7890, lng: 3.0510 }
    ],
    'Blida': [
        { name: 'Blida',    lat: 36.4700, lng: 2.8300 },
        { name: 'Boufarik', lat: 36.5750, lng: 2.9100 }
    ],
    'Boumerdes': [
        { name: 'Boumerdes',  lat: 36.7600, lng: 3.4700 },
        { name: 'Boudouaou',  lat: 36.7300, lng: 3.4100 }
    ]
};

const STATIONS = [
    { id: 'A', name: 'Sample Station A', lat: 36.7500, lng: 3.2000, types: ['recycled'],           available: 500,  price: 12, phone: '023 00 00 01' },
    { id: 'B', name: 'Sample Station B', lat: 36.7600, lng: 3.2500, types: ['recycled'],           available: 320,  price: 10, phone: '023 00 00 02' },
    { id: 'C', name: 'Sample Station C', lat: 36.7000, lng: 3.3000, types: ['recycled'],           available: 800,  price: 15, phone: '023 00 00 03' },
    { id: 'D', name: 'Sample Station D', lat: 36.6300, lng: 3.3500, types: ['recycled'],           available: 210,  price: 8,  phone: '024 00 00 04' },
    { id: 'E', name: 'Sample Station E', lat: 36.5600, lng: 3.4000, types: ['recycled'],           available: 1200, price: 14, phone: '024 00 00 05' },
    { id: 'F', name: 'Sample Station F', lat: 36.7350, lng: 3.1500, types: ['potable'],            available: 900,  price: 30, phone: '023 00 00 06' },
    { id: 'G', name: 'Sample Station G', lat: 36.7700, lng: 3.0600, types: ['potable', 'recycled'], available: 400,  price: 22, phone: '023 00 00 07' }
];


function esc(text) {
    const d = document.createElement('div');
    d.textContent = text ?? '';
    return d.innerHTML;
}

// distance in km between two GPS points 
function distanceKm(a, b) {
    const R = 6371;
    const toRad = deg => deg * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 +
              Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

const fmt = n => Number(n).toLocaleString('en-US');

const form = document.getElementById('finderForm');
const sectorEl = document.getElementById('sector');
const waterTypeEl = document.getElementById('waterType');
const usageEl = document.getElementById('usage');
const quantityEl = document.getElementById('quantity');
const qtyHint = document.getElementById('qtyHint');
const wilayaEl = document.getElementById('wilaya');
const communeEl = document.getElementById('commune');
const geoBtn = document.getElementById('geoBtn');
const geoLabel = document.getElementById('geoLabel');
const formMsg = document.getElementById('formMsg');
const resultCount = document.getElementById('resultCount');
const savesEl = document.getElementById('saves');
const rowsEl = document.getElementById('rows');

let userPos = null;      // GPS of the user, if "Use my location" 

function fillSelect(select, items, selected) {
    select.innerHTML = items.map(item => {
        const value = typeof item === 'string' ? item : item.value;
        const label = typeof item === 'string' ? item : item.label;
        return `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(label)}</option>`;
    }).join('');
}

function fillUsages() {
    fillSelect(usageEl, SECTORS[sectorEl.value]);
}

function fillCommunes() {
    fillSelect(communeEl, WILAYAS[wilayaEl.value].map(c => c.name));
}

function updateQtyHint() {
    const q = Number(quantityEl.value);
    qtyHint.textContent = q > 0 ? `= ${fmt(q * 1000)} L/day` : '';
}

fillSelect(sectorEl, Object.keys(SECTORS), 'Industry');
fillSelect(waterTypeEl, WATER_TYPES.map(t => ({ value: t.id, label: t.label })), 'recycled');
fillUsages();
fillSelect(wilayaEl, Object.keys(WILAYAS), 'Algiers');
fillCommunes();
updateQtyHint();

sectorEl.addEventListener('change', fillUsages);
wilayaEl.addEventListener('change', fillCommunes);
quantityEl.addEventListener('input', () => {
    updateQtyHint();
    quantityEl.closest('.field').classList.remove('error');
});


function setMsg(text, isError) {
    formMsg.textContent = text || '';
    formMsg.classList.toggle('error', !!isError);
}

geoBtn.addEventListener('click', () => {
    if (userPos) {
        userPos = null;
        geoBtn.classList.remove('active');
        geoLabel.textContent = 'Use my location';
        setMsg('Distances now start from the municipality center.');
        runSearch();
        return;
    }
    if (!navigator.geolocation) {
        setMsg('Location is not supported by this browser.', true);
        return;
    }
    setMsg('Getting your location…');
    navigator.geolocation.getCurrentPosition(
        pos => {
            userPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            geoBtn.classList.add('active');
            geoLabel.textContent = 'Location set ✓';
            setMsg('Distances start from your GPS location.');
            runSearch();
        },
        () => setMsg('Could not get your location. Distances will start from the municipality center.', true),
        { timeout: 8000 }
    );
});

function currentOrigin() {
    if (userPos) return userPos;
    const commune = WILAYAS[wilayaEl.value].find(c => c.name === communeEl.value);
    return { lat: commune.lat, lng: commune.lng };
}


async function findStations(params) {
    const origin = params.origin;
    return STATIONS
        .filter(s => s.types.includes(params.waterType) && s.available >= params.quantity)
        .map(s => ({ ...s, km: distanceKm(origin, s) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 5);
}

function directionsUrl(station, origin) {
    return 'https://www.google.com/maps/dir/?api=1' +
        `&origin=${origin.lat},${origin.lng}` +
        `&destination=${station.lat},${station.lng}`;
}

function stationRow(s, index, origin) {
    const best = index === 0;
    return `
        <div class="tRow dataRow">
            <span class="station"><span class="dot ${best ? 'best' : ''}"></span>${esc(s.name)}</span>
            <span>${s.km.toFixed(1)} km</span>
            <span><span class="avail ${best ? 'best' : ''}">${fmt(s.available)} m³/day</span></span>
            <span>${s.price} DA/m³</span>
            <span class="phone">${esc(s.phone)}</span>
            <span class="dirCell"><a class="dirBtn" href="${esc(directionsUrl(s, origin))}" target="_blank" rel="noopener">Directions</a></span>
        </div>`;
}

function showResults(list, params) {
    const type = WATER_TYPES.find(t => t.id === params.waterType);

    resultCount.textContent = `${list.length} proposed station${list.length === 1 ? '' : 's'}`;

    if (type.savesDrinkingWater && list.length) {
        savesEl.textContent = `Saves ${fmt(params.quantity * 1000)} L/day of drinking water`;
        savesEl.hidden = false;
    } else {
        savesEl.hidden = true;
    }

    rowsEl.innerHTML = list.length
        ? list.map((s, i) => stationRow(s, i, params.origin)).join('')
        : `<p class="emptyMsg">No station can supply ${fmt(params.quantity)} m³/day of this water type. Try a smaller quantity or another water type.</p>`;
}

async function runSearch() {
    const quantity = Number(quantityEl.value);
    const field = quantityEl.closest('.field');
    if (!quantity || quantity <= 0) {
        field.classList.add('error');
        setMsg('Please enter a quantity greater than 0.', true);
        return;
    }
    field.classList.remove('error');
    if (formMsg.classList.contains('error')) setMsg('');

    const params = {
        sector: sectorEl.value,
        usage: usageEl.value,
        waterType: waterTypeEl.value,
        quantity,
        wilaya: wilayaEl.value,
        commune: communeEl.value,
        origin: currentOrigin()
    };

    resultCount.textContent = 'Searching…';
    savesEl.hidden = true;
    rowsEl.innerHTML = '';

    try {
        showResults(await findStations(params), params);
    } catch (err) {
        console.error(err);
        resultCount.textContent = '';
        rowsEl.innerHTML = '<p class="emptyMsg">Could not load stations. Please try again.</p>';
    }
}

form.addEventListener('submit', e => {
    e.preventDefault();
    runSearch();
});

runSearch();       // first search with the default values
