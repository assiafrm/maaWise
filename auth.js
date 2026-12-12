const ROLE_PAGES = {
    citizen: 'report.html',
    bulk: 'bulk.html',
    distributor: 'distributor.html'
};

function saveSession(user) {
    localStorage.setItem('maawise_user', JSON.stringify(user));
}

function getSession() {
    return JSON.parse(localStorage.getItem('maawise_user') || 'null');
}

function goToRolePage(role) {
    window.location.href = ROLE_PAGES[role] || 'index.html';
}