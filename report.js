// ========== Éléments ==========
const form = document.getElementById('reportForm');
const toast = document.getElementById('toast');
const dropZone = document.getElementById('dropZone');
const photoInput = document.getElementById('photoInput');
const chooseBtn = document.getElementById('chooseBtn');
const previewList = document.getElementById('previewList');

let photos = [];

function validate() {
    let ok = true;
    form.querySelectorAll('input[required], textarea[required]').forEach(input => {
        const field = input.closest('.field');
        if (input.value.trim() === '') {
            field.classList.add('error');
            ok = false;
        } else {
            field.classList.remove('error');
        }
    });
    return ok;
}

form.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('input', () => input.closest('.field')?.classList.remove('error'));
});

function addPhotos(fileList) {
    for (const file of fileList) {
        if (file.type.startsWith('image/')) photos.push(file);
    }
    renderPreviews();
}

function renderPreviews() {
    previewList.innerHTML = '';
    photos.forEach((file, index) => {
        const li = document.createElement('li');

        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.alt = file.name;

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = '×';
        remove.setAttribute('aria-label', 'Remove photo');
        remove.addEventListener('click', () => {
            photos.splice(index, 1);
            renderPreviews();
        });

        li.append(img, remove);
        previewList.appendChild(li);
    });
}

chooseBtn.addEventListener('click', () => photoInput.click());
photoInput.addEventListener('change', () => {
    addPhotos(photoInput.files);
    photoInput.value = '';
});

['dragenter', 'dragover'].forEach(evt =>
    dropZone.addEventListener(evt, e => { e.preventDefault(); dropZone.classList.add('dragover'); })
);
['dragleave', 'drop'].forEach(evt =>
    dropZone.addEventListener(evt, e => { e.preventDefault(); dropZone.classList.remove('dragover'); })
);
dropZone.addEventListener('drop', e => addPhotos(e.dataTransfer.files));

form.addEventListener('submit', e => {
    e.preventDefault();
    toast.textContent = '';
    if (!validate()) return;

    const data = new FormData();
    data.append('fullName', document.getElementById('fullName').value.trim());
    data.append('city', document.getElementById('city').value.trim());
    data.append('municipality', document.getElementById('municipality').value.trim());
    data.append('gpsLink', document.getElementById('gps').value.trim());
    data.append('description', document.getElementById('description').value.trim());
    photos.forEach(file => data.append('photos', file));


    toast.textContent = 'Thank you! Your report has been submitted.';
    form.reset();
    photos = [];
    renderPreviews();
});
function prefill() {
    getUser().then(user => {
        document.getElementById('fullName').value = user.fullName || '';
        document.getElementById('city').value = user.city || '';
        document.getElementById('municipality').value = user.municipality || '';
    });
}
prefill();
