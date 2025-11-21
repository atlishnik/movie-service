const registerForm = document.getElementById('registerForm');
const registerStatus = document.getElementById('registerStatus');

function showStatus(message, type = '') {
    if (!registerStatus) return;
    registerStatus.textContent = message;
    registerStatus.classList.remove('success', 'error');
    if (type) {
        registerStatus.classList.add(type);
    }
}

function clearErrors() {
    document.querySelectorAll('[data-error]').forEach((field) => {
        field.textContent = '';
    });
}

function validate(data) {
    let valid = true;
    clearErrors();

    const name = data.get('name')?.trim();
    const email = data.get('email')?.trim();
    const password = data.get('password')?.trim();
    const confirm = data.get('confirm')?.trim();

    const setFieldError = (field, message) => {
        const el = document.querySelector(`[data-error="${field}"]`);
        if (el) el.textContent = message;
    };

    if (!name) {
        setFieldError('name', 'Введите имя');
        valid = false;
    }

    if (!email) {
        setFieldError('email', 'Введите email');
        valid = false;
    }

    if (!password || password.length < 6) {
        setFieldError('password', 'Минимальная длина пароля — 6 символов');
        valid = false;
    }

    if (confirm !== password) {
        setFieldError('confirm', 'Пароли не совпадают');
        valid = false;
    }

    return valid;
}

async function register(payload) {
    const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errorPayload = await response.json().catch(() => ({}));
        throw new Error(errorPayload.message || 'Не удалось завершить регистрацию');
    }

    return response.json().catch(() => ({}));
}

async function authenticate(credentials) {
    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(credentials)
    });

    if (!response.ok) {
        throw new Error('Регистрация успешна, но вход не выполнен. Войдите вручную.');
    }
}

if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const formData = new FormData(registerForm);
        if (!validate(formData)) {
            showStatus('Проверьте правильность заполнения полей', 'error');
            return;
        }

        const payload = {
            login: formData.get('name').trim(),
            email: formData.get('email').trim(),
            password: formData.get('password').trim()
        };

        showStatus('Создаём аккаунт...');

        try {
            await register(payload);
            showStatus('Регистрация прошла успешно! Выполняем вход...', 'success');
            await authenticate({ email: payload.email, password: payload.password });
            setTimeout(() => {
                window.location.href = '/index';
            }, 800);
        } catch (error) {
            showStatus(error.message, 'error');
        }
    });
}





