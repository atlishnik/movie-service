const apiBase = '/api';

// Элементы DOM
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const moviesGrid = document.getElementById('moviesGrid');
const loadingIndicator = document.getElementById('loadingIndicator');
const noResults = document.getElementById('noResults');
const catalogTitle = document.getElementById('catalogTitle');
const resultsCount = document.getElementById('resultsCount');
const genresFilter = document.getElementById('genresFilter');
const applyFiltersBtn = document.getElementById('applyFilters');
const resetFiltersBtn = document.getElementById('resetFilters');
const ratingFilter = document.getElementById('ratingFilter');
const ratingValue = document.getElementById('ratingValue');
const avatarContainer = document.getElementById('avatarContainer');
const logoutButton = document.querySelector('[data-action="logout"]');
const loginButton = document.querySelector('[data-action="login"]');
const registerButton = document.querySelector('[data-action="register"]');

// Текущие фильтры
let currentFilters = {
    query: '',
    sort: 'popular',
    yearFrom: null,
    yearTo: null,
    minRating: 0,
    genres: [],
    country: '',
    duration: []
};

// Список всех жанров
let allGenres = [];

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    // Получаем параметры из URL
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('query');

    if (query) {
        currentFilters.query = query;
        searchInput.value = query;
        catalogTitle.textContent = `Результаты поиска: "${query}"`;
    }

    // Загружаем жанры
    loadGenres();

    // Инициализируем обработчики
    initializeEventHandlers();

    // Загружаем фильмы после инициализации обработчиков
    loadMovies();

    // Проверяем авторизацию
    checkAuth();
});

// Загрузка жанров
async function loadGenres() {
    try {
        const response = await fetch(`${apiBase}/genres`, {
            credentials: 'include'
        });

        if (response.ok) {
            allGenres = await response.json();
            displayGenresFilter();
        } else {
            // Если эндпоинта нет, используем заглушку
            allGenres = [
                { id: 1, name: 'Драма' },
                { id: 2, name: 'Комедия' },
                { id: 3, name: 'Боевик' },
                { id: 4, name: 'Фантастика' },
                { id: 5, name: 'Ужасы' },
                { id: 6, name: 'Триллер' },
                { id: 7, name: 'Мелодрама' },
                { id: 8, name: 'Приключения' }
            ];
            displayGenresFilter();
        }
    } catch (error) {
        console.error('Ошибка загрузки жанров:', error);
    }
}

// Отображение фильтра жанров
function displayGenresFilter() {
    if (!genresFilter) return;

    genresFilter.innerHTML = allGenres.map(genre => `
        <label class="filter-checkbox">
            <input type="checkbox" name="genre" value="${genre.id}">
            <span>${genre.name}</span>
        </label>
    `).join('');
}

// Инициализация обработчиков
function initializeEventHandlers() {
    // Поиск
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            currentFilters.query = searchInput.value.trim();
            if (currentFilters.query) {
                catalogTitle.textContent = `Результаты поиска: "${currentFilters.query}"`;
            } else {
                catalogTitle.textContent = 'Каталог фильмов';
            }
            loadMovies();
        });
    }

    // Слайдер рейтинга
    if (ratingFilter && ratingValue) {
        ratingFilter.addEventListener('input', (e) => {
            ratingValue.textContent = e.target.value;
        });
    }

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
    // Сортировка
    const sortRadio = document.querySelector('input[name="sort"]:checked');
    if (sortRadio) {
        currentFilters.sort = sortRadio.value;
    }

    // Год
    const yearFrom = document.getElementById('yearFrom').value;
    const yearTo = document.getElementById('yearTo').value;
    currentFilters.yearFrom = yearFrom ? parseInt(yearFrom) : null;
    currentFilters.yearTo = yearTo ? parseInt(yearTo) : null;

    // Рейтинг
    currentFilters.minRating = parseFloat(ratingFilter.value);

    // Жанры
    const checkedGenres = Array.from(document.querySelectorAll('input[name="genre"]:checked'))
        .map(cb => parseInt(cb.value));
    currentFilters.genres = checkedGenres;

    // Страна
    currentFilters.country = document.getElementById('countryFilter').value.trim();

    // Продолжительность
    const checkedDurations = Array.from(document.querySelectorAll('input[name="duration"]:checked'))
        .map(cb => cb.value);
    currentFilters.duration = checkedDurations;

    loadMovies();
}

// Сброс фильтров
function resetFilters() {
    // Сброс сортировки
    document.querySelector('input[name="sort"][value="popular"]').checked = true;

    // Сброс полей
    document.getElementById('yearFrom').value = '';
    document.getElementById('yearTo').value = '';
    document.getElementById('ratingFilter').value = 0;
    ratingValue.textContent = '0';
    document.getElementById('countryFilter').value = '';

    // Сброс чекбоксов
    document.querySelectorAll('input[name="genre"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('input[name="duration"]').forEach(cb => cb.checked = false);

    // Сброс текущих фильтров
    currentFilters = {
        query: searchInput.value.trim(),
        sort: 'popular',
        yearFrom: null,
        yearTo: null,
        minRating: 0,
        genres: [],
        country: '',
        duration: []
    };

    loadMovies();
}

// Загрузка фильмов
async function loadMovies() {
    showLoading();
    hideNoResults();

    try {
        let endpoint = '/movies';

        // Формируем параметры запроса
        const params = new URLSearchParams();

        if (currentFilters.query) {
            params.append('query', currentFilters.query);
            endpoint = '/movies/search';
        }

        if (currentFilters.sort) {
            if (currentFilters.query) {
                params.append('sort', currentFilters.sort);
            } else {
                // Если нет поиска, используем категории
                switch (currentFilters.sort) {
                    case 'popular':
                        endpoint = '/movies/popular';
                        break;
                    case 'rating':
                        endpoint = '/movies/top-rated';
                        break;
                    case 'new':
                        endpoint = '/movies/new';
                        break;
                    case 'title':
                        endpoint = '/movies';
                        params.append('sort', 'title');
                        break;
                }
            }
        }

        const url = params.toString() ? `${endpoint}?${params.toString()}` : endpoint;

        const response = await fetch(`${apiBase}${url}`, {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        let movies = await response.json();

        // Применяем клиентские фильтры
        movies = applyClientFilters(movies);

        hideLoading();
        displayMovies(movies);

    } catch (error) {
        console.error('Ошибка загрузки фильмов:', error);
        hideLoading();
        showNoResults();
    }
}

// Применение клиентских фильтров
function applyClientFilters(movies) {
    let filtered = [...movies];

    // Фильтр по году
    if (currentFilters.yearFrom) {
        filtered = filtered.filter(m => m.releaseYear >= currentFilters.yearFrom);
    }
    if (currentFilters.yearTo) {
        filtered = filtered.filter(m => m.releaseYear <= currentFilters.yearTo);
    }

    // Фильтр по рейтингу
    if (currentFilters.minRating > 0) {
        filtered = filtered.filter(m => (m.avgRating || 0) >= currentFilters.minRating);
    }

    // Фильтр по жанрам
    if (currentFilters.genres.length > 0) {
        filtered = filtered.filter(m => {
            if (!m.genres) return false;
            const movieGenres = Array.from(m.genres).map(g => typeof g === 'object' ? g.id : g);
            return currentFilters.genres.some(g => movieGenres.includes(g));
        });
    }

    // Фильтр по стране
    if (currentFilters.country) {
        const countryLower = currentFilters.country.toLowerCase();
        filtered = filtered.filter(m =>
            m.country && m.country.toLowerCase().includes(countryLower)
        );
    }

    // Фильтр по продолжительности
    if (currentFilters.duration.length > 0) {
        filtered = filtered.filter(m => {
            if (!m.duration) return false;
            return currentFilters.duration.some(d => {
                switch (d) {
                    case 'short':
                        return m.duration <= 90;
                    case 'medium':
                        return m.duration > 90 && m.duration <= 120;
                    case 'long':
                        return m.duration > 120;
                    default:
                        return true;
                }
            });
        });
    }

    return filtered;
}

// Отображение фильмов
function displayMovies(movies) {
    if (!moviesGrid) return;

    if (!movies || movies.length === 0) {
        showNoResults();
        moviesGrid.innerHTML = '';
        return;
    }

    hideNoResults();
    resultsCount.textContent = `Найдено фильмов: ${movies.length}`;

    moviesGrid.innerHTML = movies.map(movie => createMovieCard(movie)).join('');

    // Добавляем обработчики клика
    moviesGrid.querySelectorAll('.movie-card').forEach(card => {
        card.addEventListener('click', () => {
            const movieId = card.dataset.movieId;
            window.location.href = `/movie?id=${movieId}`;
        });
    });
}

// Создание карточки фильма
function createMovieCard(movie) {
    const genres = movie.genres || [];
    const firstGenre = genres.length > 0 ? Array.from(genres)[0].name : 'Жанр не указан';
    const posterUrl = normalizeImageUrl(movie.posterUrl, '/image/films/default-poster.jpg');

    return `
        <article class="movie-card" data-movie-id="${movie.movieId}">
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
        </article>
    `;
}

// Показать индикатор загрузки
function showLoading() {
    if (loadingIndicator) loadingIndicator.classList.remove('hidden');
    if (moviesGrid) moviesGrid.innerHTML = '';
}

// Скрыть индикатор загрузки
function hideLoading() {
    if (loadingIndicator) loadingIndicator.classList.add('hidden');
}

// Показать сообщение "не найдено"
function showNoResults() {
    if (noResults) noResults.classList.remove('hidden');
    if (resultsCount) resultsCount.textContent = 'Найдено фильмов: 0';
}

// Скрыть сообщение "не найдено"
function hideNoResults() {
    if (noResults) noResults.classList.add('hidden');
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

// Функция нормализации URL изображений
function normalizeImageUrl(url, defaultImage = '/image/films/default-poster.jpg') {
    if (!url || url === 'null' || url === 'undefined' || url.trim() === '') {
        return defaultImage;
    }

    // Внешние URL оставляем как есть
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }

    // Если URL уже абсолютный (начинается с /image/)
    if (url.startsWith('/image/')) {
        return url;
    }

    // Если это просто имя файла (новый формат), добавляем путь к фильмам
    if (!url.includes('/')) {
        return '/image/films/' + url;
    }

    // Для всех остальных случаев возвращаем как есть (на случай старых форматов)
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

    // Если это просто имя файла (новый формат), добавляем путь к аватарам
    if (!url.includes('/')) {
        return '/image/avatars/' + url;
    }

    return '/image/' + url;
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