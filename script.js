
const landing = document.getElementById('landing');
const pages = document.querySelectorAll('.page');
const pageIds = ['login', 'register', 'bulk'];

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


document.getElementById('joinUsBtn').addEventListener('click', () => {
    location.hash = '#login';
});

document.getElementById('buttonJoin').addEventListener('click', () => {
    location.hash = '#join';
});


document.querySelectorAll('.choice').forEach(item => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.choice').forEach(c => c.classList.remove('selected'));
        item.classList.add('selected');
        setTimeout(() => { location.hash = '#' + item.dataset.target; }, 250);
    });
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
    input.addEventListener('input', () => input.closest('.field').classList.remove('error'));
});

function handleForm(formId, toastId, onSuccess) {
    const form = document.getElementById(formId);
    const toast = document.getElementById(toastId);
    form.addEventListener('submit', e => {
        e.preventDefault();
        if (!validate(form)) { toast.textContent = ''; return; }
        onSuccess(form, toast);
    });
}


handleForm('loginForm', 'loginToast', (form, toast) => {
    
    toast.textContent = 'Welcome back!';
});

handleForm('registerForm', 'registerToast', (form, toast) => {
    
    toast.textContent = 'Account created. You can now log in.';
    setTimeout(() => {
        form.reset();
        toast.textContent = '';
        location.hash = '#login';
    }, 1200);
});

handleForm('bulkForm', 'bulkToast', (form, toast) => {
    toast.textContent = 'Searching for the nearest treatment plant…';
});
