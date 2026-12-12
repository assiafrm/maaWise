const KINDS = {
    outage: {
        card: 'alert',
        tile: 'orange',
        tag: 'orange',
        icon: () => `<svg viewBox="0 0 40 40" width="40" height="40"><path d="M20 3C14 11 9.5 17 9.5 24a10.5 10.5 0 0 0 21 0C30.5 17 26 11 20 3z" fill="#f59e0b"/><text x="20" y="29" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="Arial">!</text></svg>`
    },
    priority: {
        card: '',
        tile: 'blue',
        tag: 'blue',
        icon: n => `<span class="plusBadge">+${n.count}</span>`
    },
    repaired: {
        card: '',
        tile: 'green',
        tag: 'green',
        icon: () => `<svg viewBox="0 0 36 36" width="36" height="36"><circle cx="18" cy="18" r="16" fill="#25a96e"/><path d="M10 18.5l5.5 5.5L26 13" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    tip: {
        card: 'tip',
        tile: 'navy',
        tag: 'navy',
        icon: () => `<svg viewBox="0 0 40 40" width="38" height="38"><path d="M20 3C14 11 9.5 17 9.5 25a10.5 10.5 0 0 0 21 0C30.5 17 26 11 20 3z" fill="#0b3c73"/><path d="M20 17c4 3 5 7 3 10-2 2-5 1-5-2 0-3 0-6 2-8z" fill="#25a96e"/></svg>`
    }
};

const notifications = [
    {
        id: 1,
        kind: 'outage',
        tag: 'SCHEDULED OUTAGE • TODAY',
        time: '12 mins ago',
        title: 'Maintenance on Main Feeder DN600 — 22:00 to 06:00',
        text: 'The teams are replacing an aging valve. Recommended storage for a 4-person household: 140 Liters.'
    },
    {
        id: 2,
        kind: 'priority',
        tag: 'PRIORITY report',
        time: '1 hour ago • Report #MW-408',
        count: 6,
        title: '6 neighbors confirmed your street leak',
        text: 'Duplicate tickets prevented. Your report has been assigned for urgent intervention.'
    },
    {
        id: 3,
        kind: 'repaired',
        tag: 'REPAIR COMPLETED',
        time: 'Yesterday',
        title: 'Pipe leak #MW-391 repaired',
        text: ''
    },
    {
        id: 4,
        kind: 'tip',
        tag: 'WATER DOCTOR TIP',
        time: '2 days ago • Weekly Habit',
        title: 'Reuse rinse water from your washing machine for balcony & floor cleaning',
        text: 'Saving ~45 Liters per cycle lowers household waste and boosts your monthly eco-score.'
    }
];

function esc(text) {
    const d = document.createElement('div');
    d.textContent = text ?? '';
    return d.innerHTML;
}

function notificationHTML(n) {
    const k = KINDS[n.kind];
    if (!k) return '';                     

    return `
        <article class="notif ${k.card}">
            <div class="nIcon ${k.tile}">${k.icon(n)}</div>
            <div class="nBody">
                <div class="nMeta">
                    <span class="tag ${k.tag}">${esc(n.tag)}</span>
                    <span class="time">${esc(n.time)}</span>
                </div>
                <h3 class="nTitle">${esc(n.title)}</h3>
                ${n.text ? `<p class="nText">${esc(n.text)}</p>` : ''}
            </div>
            ${n.kind === 'tip' ? '<button type="button" class="tipBtn" data-doctor>Ask Water Doctor</button>' : ''}
        </article>`;
}
function fillBox(id, items, emptyText) {
    const box = document.getElementById(id);
    box.innerHTML = items.length
        ? items.map(notificationHTML).join('')
        : `<p class="emptyMsg">${emptyText}</p>`;
}

function render(list) {
    fillBox('alertsList',  list.filter(n => n.kind === 'outage'),
            'No outage alerts right now.');
    fillBox('updatesList', list.filter(n => n.kind === 'priority' || n.kind === 'repaired'),
            'No updates on your reports yet.');
    fillBox('tipList',     list.filter(n => n.kind === 'tip'),
            'No tips today.');
}
function showLoading() {
    ['alertsList', 'updatesList', 'tipList'].forEach(id => {
        document.getElementById(id).innerHTML = '<p class="emptyMsg">Loading…</p>';
    });
}

function showError() {
    document.getElementById('alertsList').innerHTML =
        '<p class="emptyMsg">Could not load notifications. Please try again.</p>';
    document.getElementById('updatesList').innerHTML = '';
    document.getElementById('tipList').innerHTML = '';
}
function load() {
    showLoading();
    render(notifications);          // data from the array above
}
load();