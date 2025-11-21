const apiBase = '/api';

// Элементы DOM
const actorsGrid = document.getElementById('actorsGrid');
const loadingIndicator = document.getElementById('loadingIndicator');
const noResults = document.getElementById('noResults');
const actorsTitle = document.getElementById('actorsTitle');
const resultsCount = document.getElementById('resultsCount');
const applyFiltersBtn = document.getElementById('applyFilters');
const resetFiltersBtn = document.getElementById('resetFilters');
const avatarContainer = document.getElementById('avatarContainer');
const logoutButton = document.querySelector('[data-action="logout"]');
const loginButton = document.querySelector('[data-action="login"]');
const registerButton = document.querySelector('[data-action="register"]');

// Элементы фильтров
const actorNameFilter = document.getElementById('actorNameFilter');
const countryFilter = document.getElementById('countryFilter');
const ageFromFilter = document.getElementById('ageFrom');
const ageToFilter = document.getElementById('ageTo');
const moviesFromFilter = document.getElementById('moviesFrom');
const moviesToFilter = document.getElementById('moviesTo');

// Текущие фильтры
let currentFilters = {
    name: '',
    country: '',
    gender: '',
    ageFrom: null,
    ageTo: null,
    moviesFrom: null,
    moviesTo: null,
    sort: 'name_asc'
};

// Все актёры
let allActors = [];

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    // Загружаем актёров
    loadAllActors();

    // Инициализируем обработчики
    initializeEventHandlers();

    // Проверяем авторизацию
    checkAuth();
});

// Загрузка всех актёров
async function loadAllActors() {
    showLoading();
    hideNoResults();

    try {
        const response = await fetch(`${apiBase}/actors`, {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        allActors = await response.json();

        hideLoading();
        applyFilters();

    } catch (error) {
        console.error('Ошибка загрузки актёров:', error);
        hideLoading();
        showError('Не удалось загрузить актёров. Попробуйте позже.');
    }
}

// Инициализация обработчиков
function initializeEventHandlers() {
    // Применение фильтров
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', () => {
            applyFilters();
        });
    }

    // Сброс фильтров
    if (resetFiltersBtn) {
        resetFiltersBtn.addEventListener('click', () => {
            resetFilters();
        });
    }

    // Кнопки авторизации
    if (logoutButton) {
        logoutButton.addEventListener('click', logout);
    }
    if (loginButton) {
        loginButton.addEventListener('click', () => {
            window.location.href = '/login';
        });
    }
    if (registerButton) {
        registerButton.addEventListener('click', () => {
            window.location.href = '/register';
        });
    }
}

// Применение фильтров
function applyFilters() {
    // Получаем значения фильтров
    currentFilters.name = actorNameFilter.value.trim();
    currentFilters.country = countryFilter.value.trim();

    // Пол
    const genderRadio = document.querySelector('input[name="gender"]:checked');
    if (genderRadio) {
        currentFilters.gender = genderRadio.value;
    }

    // Возраст
    currentFilters.ageFrom = ageFromFilter.value ? parseInt(ageFromFilter.value) : null;
    currentFilters.ageTo = ageToFilter.value ? parseInt(ageToFilter.value) : null;

    // Количество фильмов
    currentFilters.moviesFrom = moviesFromFilter.value ? parseInt(moviesFromFilter.value) : null;
    currentFilters.moviesTo = moviesToFilter.value ? parseInt(moviesToFilter.value) : null;

    // Сортировка
    const sortRadio = document.querySelector('input[name="sort"]:checked');
    if (sortRadio) {
        currentFilters.sort = sortRadio.value;
    }

    // Фильтруем и отображаем актёров
    filterAndDisplayActors();
}

// Фильтрация и отображение актёров
function filterAndDisplayActors() {
    let filteredActors = [...allActors];

    // Фильтр по имени
    if (currentFilters.name) {
        filteredActors = filteredActors.filter(actor =>
            actor.fullName && actor.fullName.toLowerCase().includes(currentFilters.name.toLowerCase())
        );
    }

    // Фильтр по стране
    if (currentFilters.country) {
        filteredActors = filteredActors.filter(actor =>
            actor.country && actor.country.toLowerCase().includes(currentFilters.country.toLowerCase())
        );
    }

    // Фильтр по полу
    if (currentFilters.gender) {
        filteredActors = filteredActors.filter(actor =>
            actor.gender === currentFilters.gender
        );
    }

    // Фильтр по возрасту
    if (currentFilters.ageFrom) {
        filteredActors = filteredActors.filter(actor =>
            actor.age && actor.age >= currentFilters.ageFrom
        );
    }
    if (currentFilters.ageTo) {
        filteredActors = filteredActors.filter(actor =>
            actor.age && actor.age <= currentFilters.ageTo
        );
    }

    // Фильтр по количеству фильмов
    if (currentFilters.moviesFrom) {
        filteredActors = filteredActors.filter(actor =>
            actor.moviesCount && actor.moviesCount >= currentFilters.moviesFrom
        );
    }
    if (currentFilters.moviesTo) {
        filteredActors = filteredActors.filter(actor =>
            actor.moviesCount && actor.moviesCount <= currentFilters.moviesTo
        );
    }

    // Сортировка
    filteredActors.sort((a, b) => {
        switch (currentFilters.sort) {
            case 'name_asc':
                return (a.fullName || '').localeCompare(b.fullName || '');
            case 'name_desc':
                return (b.fullName || '').localeCompare(a.fullName || '');
            case 'age_asc':
                return (a.age || 0) - (b.age || 0);
            case 'age_desc':
                return (b.age || 0) - (a.age || 0);
            case 'movies_desc':
                return (b.moviesCount || 0) - (a.moviesCount || 0);
            default:
                return 0;
        }
    });

    displayActors(filteredActors);
}

// Сброс фильтров
function resetFilters() {
    // Сброс полей
    actorNameFilter.value = '';
    countryFilter.value = '';
    ageFromFilter.value = '';
    ageToFilter.value = '';
    moviesFromFilter.value = '';
    moviesToFilter.value = '';

    // Сброс радио-кнопок
    document.querySelector('input[name="gender"][value=""]').checked = true;
    document.querySelector('input[name="sort"][value="name_asc"]').checked = true;

    // Сброс текущих фильтров
    currentFilters = {
        name: '',
        country: '',
        gender: '',
        ageFrom: null,
        ageTo: null,
        moviesFrom: null,
        moviesTo: null,
        sort: 'name_asc'
    };

    filterAndDisplayActors();
}

// Отображение актёров
function displayActors(actors) {
    if (!actors || actors.length === 0) {
        showNoResults();
        actorsGrid.innerHTML = '';
        return;
    }

    hideNoResults();
    resultsCount.textContent = `Найдено актёров: ${actors.length}`;

    actorsGrid.innerHTML = actors.map(actor => createActorCard(actor)).join('');

    // Добавляем обработчики клика
    actorsGrid.querySelectorAll('.actor-card').forEach(card => {
        card.addEventListener('click', () => {
            const actorId = card.dataset.actorId;
            window.location.href = `/actor?id=${actorId}`;
        });
    });
}

// Создание карточки актёра
function createActorCard(actor) {
    const photoUrl = normalizeActorImageUrl(actor.photoUrl, '/image/actors/default-actor.jpg');

    return `
        <article class="actor-card" data-actor-id="${actor.actorId}">
            <img class="actor-photo" src="${photoUrl}" alt="Фото ${actor.fullName}" 
                 onerror="this.onerror=null; this.src='/image/actors/default-actor.jpg'">
            <div class="actor-body">
                <h3 class="actor-name">${actor.fullName || 'Имя не указано'}</h3>
                <div class="actor-meta">
                    <div class="actor-country">${actor.country || 'Страна не указана'}</div>
                    ${actor.age ? `<div class="actor-age">${actor.age} лет</div>` : ''}
                    ${actor.moviesCount ? `<div class="actor-movies">${actor.moviesCount} фильмов</div>` : ''}
                </div>
            </div>
        </article>
    `;
}

// Функция для нормализации URL изображений актёров
function normalizeActorImageUrl(url, defaultImage = '/image/actors/default-actor.jpg') {
    if (!url || url === 'null' || url === 'undefined' || url.trim() === '') {
        return defaultImage;
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }

    if (url.startsWith('/image/')) {
        return url;
    }

    // Если это просто имя файла (новый формат), добавляем путь к актерам
    if (!url.includes('/')) {
        return '/image/actors/' + url;
    }

    return '/image/' + url;
}

// Показать индикатор загрузки
function showLoading() {
    if (loadingIndicator) loadingIndicator.classList.remove('hidden');
    if (actorsGrid) actorsGrid.innerHTML = '';
}

// Скрыть индикатор загрузки
function hideLoading() {
    if (loadingIndicator) loadingIndicator.classList.add('hidden');
}

// Показать сообщение "не найдено"
function showNoResults() {
    if (noResults) noResults.classList.remove('hidden');
    if (resultsCount) resultsCount.textContent = 'Найдено актёров: 0';
}

// Скрыть сообщение "не найдено"
function hideNoResults() {
    if (noResults) noResults.classList.add('hidden');
}

// Показать ошибку
function showError(message) {
    actorsGrid.innerHTML = `<div class="error">${message}</div>`;
}

// Проверка аутентификации
async function checkAuth() {
    try {
        const email = localStorage.getItem("email");
        if (!email) {
            updateAuthState(false);
            return;
        }

        const response = await fetch(`${apiBase}/users/me/${encodeURIComponent(email)}`, {
            method: 'GET',
            credentials: 'include'
        });

        if (response.ok) {
            const userData = await response.json();
            updateAuthState(true, userData);
        } else {
            updateAuthState(false);
        }
    } catch (error) {
        console.error('Ошибка проверки аутентификации:', error);
        updateAuthState(false);
    }
}

// Обновление состояния авторизации
function updateAuthState(isAuthenticated, userData = null) {
    if (!logoutButton || !loginButton || !registerButton || !avatarContainer) {
        return;
    }

    if (isAuthenticated) {
        logoutButton.classList.remove('hidden');
        loginButton.classList.add('hidden');
        registerButton.classList.add('hidden');
        avatarContainer.classList.remove('hidden');
        updateAvatar(userData);
    } else {
        logoutButton.classList.add('hidden');
        loginButton.classList.remove('hidden');
        registerButton.classList.remove('hidden');
        avatarContainer.classList.add('hidden');
    }
}

// Обновление аватара
function updateAvatar(userData) {
    if (!userData || !avatarContainer) return;

    let avatarImg = avatarContainer.querySelector('img');
    if (!avatarImg) {
        avatarImg = document.createElement('img');
        avatarImg.className = 'avatar-image';
        avatarContainer.appendChild(avatarImg);
    }

    const avatarUrl = normalizeAvatarUrl(userData.avatarUrl, '/image/avatars/default-avatar.png');
    avatarImg.src = avatarUrl;
    avatarImg.alt = `Аватар пользователя ${userData.login || 'Пользователь'}`;
    avatarImg.title = userData.login || 'Пользователь';

    avatarImg.onerror = function() {
        this.src = '/image/avatars/default-avatar.png';
    };

    avatarContainer.style.cursor = 'pointer';
    avatarContainer.addEventListener('click', () => {
        window.location.href = '/profile';
    });
}

// Функция нормализации URL аватаров
function normalizeAvatarUrl(url, defaultImage = '/image/avatars/default-avatar.png') {
    if (!url || url === 'null' || url === 'undefined' || url.trim() === '') {
        return defaultImage;
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }

    if (url.startsWith('/image/')) {
        return url;
    }

    // Если это просто имя файла (новый формат), добавляем путь к аватарам
    if (!url.includes('/')) {
        return '/image/avatars/' + url;
    }

    return '/image/' + url;
}

// Выход
async function logout() {
    try {
        await fetch('/logout', {
            method: 'POST',
            credentials: 'include'
        });
    } catch (error) {
        console.error('Ошибка при выходе:', error);
    } finally {
        localStorage.clear();
        window.location.href = '/';
    }
}