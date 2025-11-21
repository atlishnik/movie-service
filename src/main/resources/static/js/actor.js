// actor.js - исправленная версия без конфликта переменных
console.log('actor.js loaded');

(function() {
    const actorApiBase = window.apiBase || '/api';
    const urlParams = new URLSearchParams(window.location.search);
    const actorId = urlParams.get('id');

    // Элементы страницы
    const actorPhoto = document.getElementById('actorPhoto');
    const actorName = document.getElementById('actorName');
    const actorBirthDate = document.getElementById('actorBirthDate');
    const actorCountry = document.getElementById('actorCountry');
    const actorMoviesGrid = document.getElementById('actorMoviesGrid');
    const yearSpan = document.getElementById('year');
    const avatarContainer = document.getElementById('avatarContainer');
    const logoutButton = document.querySelector('[data-action="logout"]');
    const loginButton = document.querySelector('[data-action="login"]');
    const registerButton = document.querySelector('[data-action="register"]');

    // Функция нормализации URL изображений актёров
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
        if (!url.includes('/')) {
            return '/image/actors/' + url;
        }
        if (url.startsWith('image/')) {
            return '/' + url;
        }
        return '/image/' + url;
    }

    // Функция нормализации URL изображений фильмов
    function normalizeMovieImageUrl(url, defaultImage = '/image/films/default-poster.jpg') {
        if (!url || url === 'null' || url === 'undefined' || url.trim() === '') {
            return defaultImage;
        }
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }
        if (url.startsWith('/image/')) {
            return url;
        }
        if (!url.includes('/')) {
            return '/image/films/' + url;
        }
        return '/image/' + url;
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
        if (!url.includes('/')) {
            return '/image/avatars/' + url;
        }
        return '/image/' + url;
    }

    // Безопасный fetch
    async function safeFetch(url, options = {}) {
        try {
            const defaultOptions = {
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                }
            };
            const response = await fetch(url, { ...defaultOptions, ...options });
            return response;
        } catch (error) {
            console.error('Fetch failed:', error);
            throw error;
        }
    }

    // Функция для проверки авторизации
    function isUserAuthenticated() {
        return localStorage.getItem("email") !== null && localStorage.getItem("userId") !== null;
    }

    // Загрузка данных актёра
    async function loadActorData() {
        if (!actorId) {
            showError('ID актёра не указан');
            return;
        }

        try {
            const response = await safeFetch(`${actorApiBase}/actors/${actorId}`);
            if (!response.ok) {
                throw new Error('Актёр не найден');
            }
            const actor = await response.json();
            displayActorData(actor);
            await loadActorMovies(actorId);
        } catch (error) {
            console.error('Ошибка загрузки данных актёра:', error);
            showError('Не удалось загрузить данные актёра');
        }
    }

    // Отображение данных актёра
    function displayActorData(actor) {
        const photoUrl = normalizeActorImageUrl(actor.photoUrl, '/image/actors/default-actor.jpg');
        actorPhoto.src = photoUrl;
        actorPhoto.alt = `Фото ${actor.fullName}`;

        actorName.textContent = actor.fullName || 'Имя не указано';
        actorBirthDate.textContent = actor.birthDate ?
            new Date(actor.birthDate).toLocaleDateString('ru-RU') : 'Не указана';
        actorCountry.textContent = actor.country || 'Не указана';
    }

    // Загрузка фильмов актёра
    async function loadActorMovies(actorId) {
        try {
            const response = await safeFetch(`${actorApiBase}/actors/${actorId}/movies`);
            let movies = [];

            if (response.ok) {
                movies = await response.json();
            } else {
                // Fallback: загружаем все фильмы и фильтруем
                const allMoviesResponse = await safeFetch(`${actorApiBase}/movies`);
                if (allMoviesResponse.ok) {
                    const allMovies = await allMoviesResponse.json();
                    movies = allMovies.filter(movie =>
                        movie.actors && Array.from(movie.actors).some(actor => actor.actorId == actorId)
                    );
                }
            }
            displayActorMovies(movies);
        } catch (error) {
            console.error('Ошибка загрузки фильмов актёра:', error);
            showNoMovies('Не удалось загрузить фильмографию');
        }
    }

    // Отображение фильмов актёра
    function displayActorMovies(movies) {
        if (!movies || movies.length === 0) {
            showNoMovies('Фильмография не найдена');
            return;
        }
        actorMoviesGrid.innerHTML = '';
        movies.forEach(movie => {
            const card = createMovieCard(movie);
            actorMoviesGrid.appendChild(card);
        });
    }

    // Создание карточки фильма
    function createMovieCard(movie) {
        const card = document.createElement('article');
        card.className = 'movie-card';
        card.dataset.movieId = movie.movieId;

        const genres = movie.genres || [];
        const firstGenre = genres.length > 0 ? Array.from(genres)[0].name : 'Жанр не указан';
        const posterUrl = normalizeMovieImageUrl(movie.posterUrl, '/image/films/default-poster.jpg');

        card.innerHTML = `
            <img class="movie-poster" src="${posterUrl}" alt="Постер фильма ${movie.title}" 
                 onerror="this.onerror=null; this.src='/image/films/default-poster.jpg'">
            <div class="movie-body">
                <h3 class="movie-title">${movie.title || 'Без названия'}</h3>
                <div class="movie-meta">
                    <span>${movie.releaseYear || '—'}</span>
                    <span>${firstGenre}</span>
                </div>
                <div class="movie-rating">
                    ★ ${(movie.avgRating || 0).toFixed(1)}
                </div>
            </div>
        `;

        card.addEventListener('click', () => {
            window.location.href = `/movie?id=${movie.movieId}`;
        });

        return card;
    }

    function showNoMovies(message) {
        actorMoviesGrid.innerHTML = `<div class="no-movies">${message}</div>`;
    }

    function showError(message) {
        const container = document.querySelector('.actor-detail-container');
        container.innerHTML = `<div class="error">${message}</div>`;
    }

    // Функции для работы с пользователем
    async function checkAuth() {
        try {
            const email = localStorage.getItem("email");
            if (!email) {
                updateAuthState(false);
                return;
            }

            const response = await safeFetch(`${actorApiBase}/users/me/${encodeURIComponent(email)}`);

            if (response.ok) {
                const userData = await response.json();
                if (userData.id) {
                    localStorage.setItem("userId", userData.id);
                }
                updateAuthState(true, userData);
            } else if (response.status === 401) {
                console.log('Сессия истекла или недействительна');
                localStorage.removeItem('email');
                localStorage.removeItem('userId');
                updateAuthState(false);
            } else {
                console.warn('Ошибка при проверке аутентификации:', response.status);
                updateAuthState(false);
            }
        } catch (error) {
            console.error('Ошибка проверки аутентификации:', error);
        }
    }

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
            console.warn('Ошибка загрузки аватара, используется дефолтный');
            this.src = '/image/avatars/default-avatar.png';
            this.onerror = null;
        };

        avatarContainer.style.cursor = 'pointer';
        avatarContainer.onclick = (e) => {
            e.stopPropagation();
            window.location.href = '/profile';
        };
    }

    async function logout() {
        if (!confirm('Вы уверены, что хотите выйти?')) {
            return;
        }

        try {
            await safeFetch('/logout', {
                method: 'POST'
            });
        } catch (error) {
            console.error('Ошибка при выходе:', error);
        } finally {
            localStorage.clear();
            window.location.href = '/';
        }
    }

    // Инициализация
    document.addEventListener('DOMContentLoaded', async () => {
        console.log('Загрузка страницы актёра...');

        // Обновление года в футере
        if (yearSpan) {
            yearSpan.textContent = new Date().getFullYear();
        }

        // Проверяем авторизацию
        await checkAuth();

        // Загружаем данные актёра
        await loadActorData();

        // Обработчики для кнопок авторизации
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
    });
})();