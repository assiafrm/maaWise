
function openWaterDoctor() {
    console.log('Ask Water Doctor clicked');
}

document.querySelectorAll('[data-doctor]').forEach(btn => {
    btn.addEventListener('click', openWaterDoctor);
});
async function getUser() {
    const saved = JSON.parse(localStorage.getItem('maawise_user') || 'null');
    if (saved && (saved.fullName || saved.firstName)) {
        return {
            fullName: saved.fullName || `${saved.firstName} ${saved.lastName || ''}`.trim(),
            city: saved.city || '',
            municipality: saved.municipality || '',
            photo: saved.photoUrl || saved.photo || ''
        };
    }
    return { fullName: 'Full Name', city: 'Algiers (Alger)', municipality: 'Oued Smar', photo: '' };
}
function esc(text) {
    const d = document.createElement('div');
    d.textContent = text ?? '';
    return d.innerHTML;
} 