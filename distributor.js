const operators = [
    { name: 'Regional Water Operator', communes: ['Bab Ezzouar', 'Oued Smar'] }
];

const reports = [
    { id: 'MW-412', place: 'Place', type: 'Large Gush',  confirmations: 14, days: 3, severity: 'high',   status: 'dispatched' },
    { id: 'MW-409', place: 'Place', type: 'Steady Flow', confirmations: 9,  days: 2, severity: 'medium', status: 'verified'   },
    { id: 'MW-415', place: 'Place', type: 'Medium Seep', confirmations: 4,  days: 1, severity: 'low',    status: 'reported'   },
    { id: 'MW-398', place: 'Place', type: 'Meter Leak',  confirmations: 7,  days: 4, severity: 'low',    status: 'repaired'   }
];

const FLOW = {
    reported:   { label: 'Reported',        action: 'Verify & Queue', btn: 'blue',  next: 'verified'   },
    verified:   { label: 'Verified',        action: 'Dispatch Crew',  btn: 'navy',  next: 'dispatched' },
    dispatched: { label: 'Crew Dispatched', action: 'Mark Repaired',  btn: 'green', next: 'repaired'   },
    repaired:   { label: '✓ Repaired',      action: 'view again',     btn: 'soft',  next: 'verified'   }
};
const SEVERITY_RANK = { high: 0, medium: 1, low: 2 };

function esc(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

const rowsEl = document.getElementById('reportRows');

function openText(r) {
    if (r.status === 'repaired') return '<span class="rOpen closed">Closed</span>';
    return `<span class="rOpen">Open ${r.days} ${r.days > 1 ? 'days' : 'day'}</span>`;
}

function renderReports() {
    const sorted = [...reports].sort((a, b) => {
        const aDone = a.status === 'repaired', bDone = b.status === 'repaired';
        if (aDone !== bDone) return aDone ? 1 : -1;
        if (SEVERITY_RANK[a.severity] !== SEVERITY_RANK[b.severity]) return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
        return b.confirmations - a.confirmations;
    });

    rowsEl.innerHTML = sorted.map(r => {
        const step = FLOW[r.status];
        const barClass = r.status === 'repaired' ? 'done' : r.severity;
        const statusClass = r.status === 'repaired' ? 'repaired' : r.status;
        return `
            <div class="tRow dataRow">
                <div class="info">
                    <span class="bar ${barClass}"></span>
                    <div>
                        <p class="rId">#${esc(r.id)} • ${esc(r.place)}</p>
                        <p class="rSub">${esc(r.type)} • ${r.confirmations} confirmations</p>
                        ${openText(r)}
                    </div>
                </div>
                <div><span class="chip ${statusClass}">${step.label}</span></div>
                <div><button type="button" class="actionBtn ${step.btn}" data-id="${esc(r.id)}">${step.action}</button></div>
            </div>`;
    }).join('');
}

rowsEl.addEventListener('click', e => {
    const btn = e.target.closest('.actionBtn');
    if (!btn) return;
    const report = reports.find(r => r.id === btn.dataset.id);
    report.status = FLOW[report.status].next;

    renderReports();
});

renderReports();

const operatorBtn = document.getElementById('operatorBtn');
const operatorMenu = document.getElementById('operatorMenu');
const operatorName = document.getElementById('operatorName');
let currentOperator = operators[0];

function renderOperatorMenu() {
    operatorMenu.innerHTML = operators.map(o =>
        `<li role="option" data-name="${esc(o.name)}" aria-selected="${o === currentOperator}">${esc(o.name)}</li>`
    ).join('');
}

function toggleMenu(open) {
    operatorMenu.hidden = !open;
    operatorBtn.setAttribute('aria-expanded', open);
}

operatorBtn.addEventListener('click', () => toggleMenu(operatorMenu.hidden));
operatorMenu.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (!li) return;
    currentOperator = operators.find(o => o.name === li.dataset.name);
    operatorName.textContent = currentOperator.name;
    renderOperatorMenu();
    renderChips();
    toggleMenu(false);
});
document.addEventListener('click', e => {
    if (!e.target.closest('#operator')) toggleMenu(false);
});
renderOperatorMenu();

const form = document.getElementById('announceForm');
const typeBtns = document.querySelectorAll('.typeBtn');
const dateRow = document.getElementById('dateRow');
const titleInput = document.getElementById('title');
const messageInput = document.getElementById('message');
const start = document.getElementById('start');
const end = document.getElementById('end');
const entire = document.getElementById('entireRegion');
const chipsEl = document.getElementById('chips');
const toast = document.getElementById('toast');
const defaults = { title: titleInput.value, message: messageInput.value, start: start.value, end: end.value };

let type = 'cut';                 

typeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        type = btn.dataset.type;
        typeBtns.forEach(b => {
            const on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', on);
        });
        dateRow.hidden = type !== 'cut';     
        clearErrors();
    });
});

function renderChips() {
    chipsEl.innerHTML = currentOperator.communes.map(c => `
        <button type="button" class="chip2 ${selected.has(c) ? 'selected' : ''}" data-name="${esc(c)}" ${entire.checked ? 'disabled' : ''}>${esc(c)}</button>
    `).join('');
}

chipsEl.addEventListener('click', e => {
    const chip = e.target.closest('.chip2');
    if (!chip || chip.disabled) return;
    const name = chip.dataset.name;
    selected.has(name) ? selected.delete(name) : selected.add(name);
    document.getElementById('communeGroup').classList.remove('error');
    renderChips();
});

entire.addEventListener('change', () => {
    document.getElementById('communeGroup').classList.remove('error');
    renderChips();
});
renderChips();

function setError(el, show, text) {
    const field = el.closest('.field');
    field.classList.toggle('error', show);
    if (text) field.querySelector('.msg').textContent = text;
}

function clearErrors() {
    form.querySelectorAll('.field.error').forEach(f => f.classList.remove('error'));
}

function validate() {
    let ok = true;

    const titleEmpty = titleInput.value.trim() === '';
    setError(titleInput, titleEmpty);
    if (titleEmpty) ok = false;

    const msgEmpty = messageInput.value.trim() === '';
    setError(messageInput, msgEmpty);
    if (msgEmpty) ok = false;

    if (type === 'cut') {
        const noStart = start.value === '';
        setError(start, noStart);
        if (noStart) ok = false;

        const badEnd = end.value === '' || (start.value !== '' && end.value <= start.value);
        setError(end, badEnd, end.value === '' ? 'Choose an end date.' : 'End must be after start.');
        if (badEnd) ok = false;
    }

    const noCommune = !entire.checked && selected.size === 0;
    document.getElementById('communeGroup').classList.toggle('error', noCommune);
    if (noCommune) ok = false;

    return ok;
}

form.querySelectorAll('input[type="text"], input[type="datetime-local"], textarea').forEach(input => {
    input.addEventListener('input', () => input.closest('.field').classList.remove('error'));
});

form.addEventListener('submit', e => {
    e.preventDefault();
    toast.textContent = '';
    if (!validate()) return;

    const announcement = {
        operator: currentOperator.name,
        type: type === 'cut' ? 'water_cut' : 'tip',
        title: titleInput.value.trim(),
        message: messageInput.value.trim(),
        start: type === 'cut' ? start.value : null,
        end: type === 'cut' ? end.value : null,
        communes: entire.checked ? 'ALL' : [...selected]
    };
    toast.textContent = 'Announcement published.';
});

document.getElementById('cancelBtn').addEventListener('click', () => {
    titleInput.value = defaults.title;
    messageInput.value = defaults.message;
    start.value = defaults.start;
    end.value = defaults.end;
    entire.checked = false;
    selected = new Set(['Bab Ezzouar']);
    renderChips();
    clearErrors();
    toast.textContent = '';
});
