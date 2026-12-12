const landing = document.getElementById('landing');
const pages = document.querySelectorAll('.page');
const pageIds = ['login', 'register'];

function route() {
    const id = location.hash.slice(1);

    if (pageIds.includes(id)) {
        landing.style.display = 'none';
        pages.forEach(p => p.classList.toggle('active', p.id === id));
        window.scrollTo(0, 0);
    } else {
        pages.forEach(p => p.classList.remove('active'));
        landing.style.display = 'block';
        const section = document.getElementById(id);
        if (section) section.scrollIntoView({ behavior: 'smooth' });
        else window.scrollTo(0, 0);
    }
}
window.addEventListener('hashchange', route);
route();

const joinUsBtn = document.getElementById('joinUsBtn');
if (joinUsBtn) joinUsBtn.addEventListener('click', () => { location.hash = '#login'; });

document.querySelectorAll('[data-go]').forEach(btn => {
    btn.addEventListener('click', () => { location.hash = '#' + btn.dataset.go; });
});

function validate(form) {
    let ok = true;
    form.querySelectorAll('input, select').forEach(input => {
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

document.querySelectorAll('form input, form select').forEach(input => {
    const clear = () => input.closest('.field').classList.remove('error');
    input.addEventListener('input', clear);
    input.addEventListener('change', clear);   // needed for <select>
});

function handleForm(formId, toastId, onSuccess) {
    const form = document.getElementById(formId);
    const toast = document.getElementById(toastId);
    if (!form || !toast) return;
    form.addEventListener('submit', e => {
        e.preventDefault();
        if (!validate(form)) { toast.textContent = ''; return; }
        onSuccess(form, toast);
    });
}

handleForm('loginForm', 'loginToast', (form, toast) => {
    const role = document.getElementById('loginRole').value;
    toast.textContent = 'Welcome back!';
    setTimeout(() => goToRolePage(role), 800);
});

handleForm('registerForm', 'registerToast', (form, toast) => {
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const role = document.getElementById('regRole').value;

    saveSession({
        firstName: firstName,
        lastName: lastName,
        fullName: firstName + ' ' + lastName,
        email: document.getElementById('regEmail').value.trim(),
        address: document.getElementById('address').value.trim(),
        role: role
    });

    toast.textContent = 'Account created.';
    setTimeout(() => goToRolePage(role), 800);
});