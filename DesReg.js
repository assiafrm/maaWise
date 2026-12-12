const form = document.getElementById('registerForm');
const toast = document.getElementById('toast');

function validate() {
    let ok = true;
    form.querySelectorAll('input').forEach(input => {
        const field = input.closest('.field');
        if (input.value.trim() === '' || !input.checkValidity()) {
            field.classList.add('error');
            ok = false;
        } else {
            field.classList.remove('error');
        }
    });
    return ok;
}

form.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', () => input.closest('.field').classList.remove('error'));
});

form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) { toast.textContent = ''; return; }

    // TODO: send the data to your backend here
    toast.textContent = 'Distributor account created.';
    setTimeout(() => {
        form.reset();
        toast.textContent = '';
    }, 1500);
});