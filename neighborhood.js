let reports = [
    { id: 'MW-412', color: 'red', status: 'Crew Dispatched', statusClass: 'dispatched',
      title: 'Mainline Street Gush — place',
      text: 'Pressurized water pooling across two lanes and eroding asphalt edge.',
      photo: '', count: 14, date: '2026-12-08', confirmed: false, boost: '' },
    { id: 'MW-408', color: 'orange', status: 'Queued for distributor', statusClass: '',
      title: 'Cracked Meter Valve Chamber — place',
      text: 'Steady flow overflowing from sidewalk meter pit into storm drain.',
      photo: '', count: 9, date: '2026-12-05', confirmed: true, boost: '' },
    { id: 'MW-420', color: 'blue', status: 'Under Review', statusClass: '',
      title: 'Curbside Pipe Joint Seepage — place',
      text: 'Continuous bubbling through curb seam near pedestrian crossing.',
      photo: '', count: 4, date: '2026-12-10', confirmed: false, boost: '+4 pts priority boost' }
];

const list = document.getElementById('reportList');
const openCount = document.getElementById('openCount');
const sortBtns = document.querySelectorAll('.sortBtn');

function cardHTML(r) {
    return `
        <article class="reportCard ${esc(r.color)} ${r.confirmed ? 'confirmed' : ''}" data-id="${esc(r.id)}">
            <div class="thumb"><img src="${esc(r.photo)}" alt=""></div>
            <div class="rBody">
                <span class="status ${esc(r.statusClass)}">${esc(r.status)}</span>
                <h3 class="rTitle">${esc(r.title)}</h3>
                <p class="rText">${esc(r.text)}</p>
            </div>
            <div class="confirmPanel">
                <span class="count">${r.count}</span>
                <span class="countLabel">Neighbor Confirmations</span>
                <button type="button" class="confirmBtn">${r.confirmed ? '✓ Confirmed by You' : 'Confirm Leak (+1)'}</button>
                ${r.boost && !r.confirmed ? `<p class="boost">${esc(r.boost)}</p>` : ''}
            </div>
        </article>`;
}

function render() {
    list.innerHTML = reports.length
        ? reports.map(cardHTML).join('')
        : '<p class="emptyMsg">No open reports near you.</p>';
    openCount.textContent = reports.length + (reports.length === 1 ? ' Open Leak' : ' Open Leaks');
}
 
function sortReports(mode) {
    reports.sort((a, b) => mode === 'priority'
        ? b.count - a.count
        : new Date(b.date) - new Date(a.date));
}

sortBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        sortBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        sortReports(btn.dataset.sort);
        render();
    });
});

list.addEventListener('click', e => {
    const btn = e.target.closest('.confirmBtn');
    if (!btn) return;
    const r = reports.find(x => x.id === btn.closest('.reportCard').dataset.id);

    r.confirmed = !r.confirmed;
    r.count += r.confirmed ? 1 : -1;
    render();
});

function load() {
    list.innerHTML = '<p class="emptyMsg">Loading…</p>';
    sortReports('priority');
    render();
}
load();

/* Backend version, replaces load():
async function load() {
    list.innerHTML = '<p class="emptyMsg">Loading…</p>';
    try {
        const res = await fetch('/api/neighborhood-reports');
        if (!res.ok) throw new Error();
        reports = await res.json();
        sortReports('priority');
        render();
    } catch {
        list.innerHTML = '<p class="emptyMsg">Could not load reports. Please try again.</p>';
    }
}
*/
