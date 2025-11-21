const loginForm = document.getElementById('loginForm');
const statusElement = document.getElementById('loginStatus');

function setStatus(message, type = '') {
    if (!statusElement) return;
    statusElement.textContent = message;
    statusElement.classList.remove('success', 'error');
    if (type) {
        statusElement.classList.add(type);
    }
}

async function login(credentials) {
    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(credentials)
    });

    const responseData = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 403 && responseData.error === 'ACCOUNT_BLOCKED') {
            throw new Error(responseData.message || 'Аккаунт заблокирован');
        }
        throw new Error(responseData.message || 'Не удалось выполнить вход');
    }

    return responseData;
}

// Функция получения информации о пользователе по email
async function getUserInfoByEmail(email) {
    const response = await fetch(`/api/users/me/${encodeURIComponent(email)}`, {
        method: 'GET',
        credentials: 'include'
    });

    if (!response.ok) {
        throw new Error('Не удалось получить информацию о пользователе');
    }

    return response.json();
}

function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
}

function validateForm(formData) {
    let isValid = true;

    const email = formData.get('email')?.trim();
    const password = formData.get('password')?.trim();

    const emailError = document.querySelector('[data-error="email"]');
    const passwordError = document.querySelector('[data-error="password"]');

    if (emailError) emailError.textContent = '';
    if (passwordError) passwordError.textContent = '';

    if (!email) {
        if (emailError) emailError.textContent = 'Введите email';
        isValid = false;
    }

    if (!password) {
        if (passwordError) passwordError.textContent = 'Введите пароль';
        isValid = false;
    }

    return isValid;
}

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const formData = new FormData(loginForm);
        if (!validateForm(formData)) {
            setStatus('Проверьте правильность заполнения полей', 'error');
            return;
        }

        const credentials = {
            email: formData.get('email').trim(),
            password: formData.get('password').trim()
        };

        setStatus('Выполняем вход...');

        try {
            await login(credentials);
            setStatus('Вы успешно вошли!', 'success');

            // Сохраняем email в localStorage ДО перехода
            localStorage.setItem("email", credentials.email);

            // Получаем информацию о пользователе для проверки роли
            try {
                const userInfo = await getUserInfoByEmail(credentials.email);

                // Задержка для отображения сообщения об успехе
                setTimeout(() => {
                    if (userInfo.role === 'ADMIN') {
                        window.location.href = '/admin';
                    } else {
                        window.location.href = '/index';
                    }
                }, 800);

            } catch (error) {
                console.error('Ошибка получения информации о пользователе:', error);
                // В случае ошибки перенаправляем на главную
                setTimeout(() => {
                    window.location.href = '/index';
                }, 800);
            }

        } catch (error) {
            // ✅ ДОБАВЛЕНО: Специальное оформление для сообщения о блокировке
            if (error.message.includes('заблокирован')) {
                setStatus('❌ ' + error.message, 'error');
            } else {
                setStatus(error.message, 'error');
            }
        }
    });
}