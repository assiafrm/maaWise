let myReports = [
    { id: 'MW-412', place: 'place', submitted: 'Dec 08, 2026', neighbors: 14, status: 'dispatched' },
    { id: 'MW-391', place: 'place', submitted: 'Nov 24, 2026', repairedIn: '18 hours', neighbors: 8, status: 'repaired' },
    { id: 'MW-354', place: 'place', submitted: 'Nov 09, 2026', repairedIn: '26 hours', neighbors: 6, status: 'repaired' },
    { id: 'MW-310', place: 'place', submitted: 'Oct 17, 2026', repairedIn: '14 hours', neighbors: 3, status: 'repaired' }
];

const ICON_OPEN = '<svg viewBox="0 0 26 30" width="24" height="28"><path d="M13 2C9 7.5 5 12 5 17.5a8 8 0 0 0 16 0C21 12 17 7.5 13 2z" fill="#00a8e8"/></svg>';
const ICON_DONE = '<svg viewBox="0 0 28 28" width="28" height="28"><circle cx="14" cy="14" r="13" fill="#25a96e"/><path d="M8 14.5l4 4 8-8.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function rowHTML(r) {
    const done = r.status === 'repaired';
    const sub = `Submitted ${r.submitted}` + (done && r.repairedIn ? ` • Repaired in ${r.repairedIn}` : '');
    const chip = done
        ? '<span class="chip repaired">✓ Repaired</span>'
        : '<span class="chip dispatched">Crew Dispatched</span>';

    return `
        <div class="tRow">
            <div class="rId">
                <span class="rIcon ${done ? 'done' : 'open'}">${done ? ICON_DONE : ICON_OPEN}</span>
                <div>
                    <p class="rName">#${esc(r.id)} • ${esc(r.place)}</p>
                    <p class="rSub">${esc(sub)}</p>
                </div>
            </div>
            <div><span class="chip neighbors">${r.neighbors} Neighbors</span></div>
            <div>${chip}</div>
        </div>`;
}

function renderReports() {
    document.getElementById('reportRows').innerHTML = myReports.length
        ? myReports.map(rowHTML).join('')
        : '<p class="emptyMsg" style="margin:20px">You have not submitted any report yet.</p>';
}


function fillProfile(user) {
    document.getElementById('fullName').textContent = user.fullName;
    document.getElementById('cityValue').textContent = user.city;
    document.getElementById('munValue').textContent = user.municipality;
    if (user.photo) document.getElementById('avatarImg').src = user.photo;
}

getUser().then(fillProfile);      
renderReports();

/* Backend version for the table:
fetch('/api/my-reports')
    .then(res => res.json())
    .then(data => { myReports = data; renderReports(); });
*/

const editBtn = document.getElementById('editBtn');
const editError = document.getElementById('editError');
const editable = document.querySelectorAll('[data-editable]');   // name, city, municipality

let editing = false;

function startEdit() {
    editable.forEach(el => {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = el.textContent.trim();
        input.setAttribute('aria-label', el.dataset.editable);
        el.textContent = '';
        el.appendChild(input);
    });
    editable[0].querySelector('input').focus();
    editBtn.textContent = 'Save';
    editing = true;
}

function saveEdit() {
    const inputs = [...editable].map(el => el.querySelector('input'));

    if (inputs.some(i => i.value.trim() === '')) {
        editError.textContent = 'Please fill in your name, city and municipality.';
        return;
    }
    editError.textContent = '';

    editable.forEach((el, i) => { el.textContent = inputs[i].value.trim(); });

    editBtn.textContent = 'Edit Profile';
    editing = false;
}

editBtn.addEventListener('click', () => (editing ? saveEdit() : startEdit()));