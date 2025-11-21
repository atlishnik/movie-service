const apiBase = '/api';

const logoutButton = document.querySelector('[data-action="logout"]');
const loginButton = document.querySelector('[data-action="login"]');
const registerButton = document.querySelector('[data-action="register"]');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const searchDropdown = document.getElementById('searchDropdown');
const searchResults = document.getElementById('searchResults');
const showMoreButton = document.getElementById('showMoreButton');
const showMoreLink = document.getElementById('showMoreLink');
const filterButtons = document.querySelectorAll('.filter-button');
const avatarContainer = document.getElementById('avatarContainer');
const ctaSection = document.getElementById('ctaSection');

const popularContainer = document.getElementById('popularMovies');
const newContainer = document.getElementById('newMovies');
const yearSpan = document.getElementById('year');

const headerNav = document.querySelector('.header-nav');
const actorsPreview = document.getElementById('actorsPreview');
const mobileMenuButton = document.createElement('button');

let searchTimeout = null;
let currentSearchQuery = '';
let allMovies = []; // Кэш всех фильмов для клиентской фильтрации

if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
}

// Функция для создания карточки актёра
function createActorCard(actor) {
    const card = document.createElement('article');
    card.className = 'movie-card';
    card.dataset.actorId = actor.actorId;

    const photoUrl = normalizeActorImageUrl(actor.photoUrl, '/image/actors/default-actor.jpg');

    card.innerHTML = `
        <img class="movie-poster" src="${photoUrl}" alt="Фото ${actor.fullName}" 
             onerror="this.onerror=null; this.src='/image/actors/default-actor.jpg'">
        <div class="movie-body">
            <h3 class="movie-title">${actor.fullName || 'Имя не указано'}</h3>
            <div class="movie-meta">
                <span>Актёр</span>
                <span>${actor.country || '—'}</span>
            </div>
        </div>
    `;

    card.addEventListener('click', () => {
        window.location.href = `/actor?id=${actor.actorId}`;
    });

    return card;
}

// Загрузка превью актёров для главной страницы
async function loadActorsPreview() {
    if (!actorsPreview) return;

    try {
        actorsPreview.innerHTML = '<p>Загрузка...</p>';

        const response = await fetch(`${apiBase}/actors`, {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        const actors = await response.json();
        const previewActors = actors.slice(0, 8);

        actorsPreview.innerHTML = '';

        if (!previewActors || !previewActors.length) {
            actorsPreview.innerHTML = '<p>Актёры не найдены.</p>';
            return;
        }

        previewActors.forEach(actor => {
            const card = createActorCard(actor);
            actorsPreview.appendChild(card);
        });

    } catch (error) {
        console.error('Ошибка загрузки актёров:', error);
        actorsPreview.innerHTML = '<p>Не удалось загрузить актёров.</p>';
    }
}

// Функция для создания мобильного меню
function createMobileMenu() {
    if (window.innerWidth > 768) return;

    mobileMenuButton.className = 'mobile-menu-button';
    mobileMenuButton.innerHTML = '☰';
    mobileMenuButton.setAttribute('aria-label', 'Открыть меню');

    const headerSearchWrapper = document.querySelector('.header-search-wrapper');
    headerSearchWrapper.parentNode.insertBefore(mobileMenuButton, headerSearchWrapper);

    const mobileNav = document.createElement('nav');
    mobileNav.className = 'mobile-nav hidden';

    const navLinks = headerNav ? headerNav.innerHTML : `
        <a href="/index" class="nav-link">Главная</a>
        <a href="/actors" class="nav-link">Актёры</a>
        <a href="/catalog" class="nav-link">Фильмы</a>
    `;

    mobileNav.innerHTML = navLinks;
    document.querySelector('.header').appendChild(mobileNav);

    mobileMenuButton.addEventListener('click', () => {
        mobileNav.classList.toggle('active');
        mobileMenuButton.innerHTML = mobileNav.classList.contains('active') ? '✕' : '☰';
    });

    document.addEventListener('click', (e) => {
        if (!mobileNav.contains(e.target) && !mobileMenuButton.contains(e.target)) {
            mobileNav.classList.remove('active');
            mobileMenuButton.innerHTML = '☰';
        }
    });
}

// ОСНОВНАЯ ФУНКЦИЯ ПОИСКА - ИЩЕТ И ФИЛЬМЫ И АКТЁРОВ
async function performSearch(query) {
    if (!query || query.length < 2) {
        hideSearchDropdown();
        return;
    }

    try {
        const [moviesResponse, actorsResponse] = await Promise.all([
            fetch(`${apiBase}/movies/search?query=${encodeURIComponent(query)}`, {
                credentials: 'include'
            }),
            fetch(`${apiBase}/actors/search?name=${encodeURIComponent(query)}`, {
                credentials: 'include'
            })
        ]);

        let movies = [];
        let actors = [];

        if (moviesResponse.ok) {
            movies = await moviesResponse.json();
        } else {
            console.error('Ошибка при поиске фильмов:', moviesResponse.status);
        }

        if (actorsResponse.ok) {
            actors = await actorsResponse.json();
        } else {
            console.error('Ошибка при поиске актёров:', actorsResponse.status);
        }

        const limitedMovies = movies.slice(0, 5);
        const limitedActors = actors.slice(0, 5);
        const hasMore = movies.length > 5 || actors.length > 5;

        displaySearchResults(limitedMovies, limitedActors, hasMore, query);
        showSearchDropdown();

    } catch (error) {
        console.error('Ошибка поиска:', error);
        if (searchResults) {
            searchResults.innerHTML = '<div class="search-result-empty">Ошибка при поиске</div>';
            showSearchDropdown();
        }
    }
}

// ФУНКЦИЯ ОТОБРАЖЕНИЯ РЕЗУЛЬТАТОВ ПОИСКА
function displaySearchResults(movies, actors, hasMore = false, query = '') {
    if (!searchResults) return;

    const hasMovies = movies && movies.length > 0;
    const hasActors = actors && actors.length > 0;

    if (!hasMovies && !hasActors) {
        searchResults.innerHTML = '<div class="search-result-empty">Ничего не найдено</div>';
        showMoreButton.classList.add('hidden');
        return;
    }

    let html = '';

    if (hasMovies) {
        html += '<div class="search-category">Фильмы</div>';
        movies.forEach(movie => {
            const genres = movie.genres || [];
            const firstGenre = genres.length > 0 ? Array.from(genres)[0].name : 'Жанр не указан';
            const posterUrl = normalizeImageUrl(movie.posterUrl, '/image/films/default-poster.jpg');

            html += `
                <div class="search-result-item" data-movie-id="${movie.movieId}" data-type="movie">
                    <img src="${posterUrl}" alt="${movie.title}" class="search-result-poster" 
                         onerror="this.onerror=null; this.src='/image/films/default-poster.jpg'">
                    <div class="search-result-info">
                        <div class="search-result-title">${movie.title || 'Без названия'}</div>
                        <div class="search-result-meta">
                            <span>${movie.releaseYear || '—'}</span>
                            <span>${firstGenre}</span>
                            <span class="search-result-rating">★ ${(movie.avgRating || 0).toFixed(1)}</span>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    if (hasActors) {
        html += '<div class="search-category">Актёры</div>';
        actors.forEach(actor => {
            const photoUrl = normalizeActorImageUrl(actor.photoUrl, '/image/actors/default-actor.jpg');

            html += `
                <div class="search-result-item" data-actor-id="${actor.actorId}" data-type="actor">
                    <img src="${photoUrl}" alt="${actor.fullName}" class="search-result-poster" 
                         onerror="this.onerror=null; this.src='/image/actors/default-actor.jpg'">
                    <div class="search-result-info">
                        <div class="search-result-title">${actor.fullName || 'Имя не указано'}</div>
                        <div class="search-result-meta">
                            <span>Актёр</span>
                            <span>${actor.country || '—'}</span>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    searchResults.innerHTML = html;

    searchResults.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const type = item.dataset.type;
            hideSearchDropdown();

            if (type === 'movie' && item.dataset.movieId) {
                window.location.href = `/movie?id=${item.dataset.movieId}`;
            } else if (type === 'actor' && item.dataset.actorId) {
                window.location.href = `/actor?id=${item.dataset.actorId}`;
            }
        });
    });

    if (hasMore && query) {
        showMoreLink.href = `/search?query=${encodeURIComponent(query)}`;
        showMoreButton.classList.remove('hidden');
    } else {
        showMoreButton.classList.add('hidden');
    }
}

// ЗАГРУЗКА ПОПУЛЯРНЫХ ДЛЯ ПОКАЗА ПРИ ФОКУСЕ
async function loadPopularForSearch() {
    try {
        const [moviesResponse, actorsResponse] = await Promise.all([
            fetch(`${apiBase}/movies`, {
                credentials: 'include'
            }),
            fetch(`${apiBase}/actors`, {
                credentials: 'include'
            })
        ]);

        let movies = [];
        let actors = [];

        if (moviesResponse.ok) {
            movies = await moviesResponse.json();
        }
        if (actorsResponse.ok) {
            actors = await actorsResponse.json();
        }

        const limitedMovies = movies.slice(0, 3);
        const limitedActors = actors.slice(0, 3);

        displaySearchResults(limitedMovies, limitedActors, false);
        showSearchDropdown();
    } catch (error) {
        console.error('Ошибка загрузки популярных:', error);
    }
}

// ИНИЦИАЛИЗАЦИЯ ОБРАБОТЧИКОВ ПОИСКА
function initializeSearchHandlers() {
    if (!searchInput) return;

    searchInput.addEventListener('focus', () => {
        if (!searchInput.value.trim()) {
            loadPopularForSearch();
        }
    });

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        currentSearchQuery = query;

        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }

        if (query.length >= 2) {
            searchTimeout = setTimeout(() => {
                performSearch(query);
            }, 300);
        } else if (query.length === 0) {
            loadPopularForSearch();
        } else {
            hideSearchDropdown();
        }
    });

    document.addEventListener('click', (e) => {
        if (!searchForm.contains(e.target) && !searchDropdown.contains(e.target)) {
            hideSearchDropdown();
        }
    });
}

// Функция нормализации URL изображений фильмов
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

    // Если это просто имя файла (новый формат), добавляем путь к актерам
    if (!url.includes('/')) {
        return '/image/actors/' + url;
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

    // Если это просто имя файла (новый формат), добавляем путь к аватарам
    if (!url.includes('/')) {
        return '/image/avatars/' + url;
    }

    return '/image/' + url;
}

// Проверка роли администратора
async function checkAdminRedirect(userData) {
    if (userData && userData.role === 'ADMIN') {
        if (window.location.pathname === '/index' || window.location.pathname === '/') {
            console.log('Администратор обнаружен, перенаправление в админ-панель');
            window.location.href = '/admin';
        }
    }
}

// Функция создания карточки фильма с кликабельностью
function createMovieCard(movie) {
    const card = document.createElement('article');
    card.className = 'movie-card';
    card.dataset.movieId = movie.movieId;
    card.style.cursor = 'pointer';

    const genres = movie.genres || [];
    const firstGenre = genres.length > 0 ?
        (typeof genres[0] === 'string' ? genres[0] : genres[0].name)
        : 'Жанр не указан';

    const posterUrl = normalizeImageUrl(movie.posterUrl, '/image/films/default-poster.jpg');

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

    // Добавляем обработчик клика
    card.addEventListener('click', () => {
        window.location.href = `/movie?id=${movie.movieId}`;
    });

    return card;
}

// УНИВЕРСАЛЬНАЯ ФУНКЦИЯ ЗАГРУЗКИ ФИЛЬМОВ
async function fetchMovies(endpoint, container, fallbackEndpoint = '/movies') {
    if (!container) {
        console.warn(`Контейнер для ${endpoint} не найден на этой странице`);
        return;
    }

    container.innerHTML = '<p>Загрузка...</p>';

    try {
        console.log(`Пытаемся загрузить фильмы с: ${endpoint}`);
        const response = await fetch(`${apiBase}${endpoint}`, {
            credentials: 'include'
        });

        console.log(`Ответ от ${endpoint}:`, response.status);

        let movies = [];

        if (response.ok) {
            movies = await response.json();
            console.log(`Успешно загружено ${movies.length} фильмов с ${endpoint}`);
        } else if (response.status === 400 || response.status === 500) {
            // Если специализированный эндпоинт не работает, пробуем загрузку всех фильмов
            console.warn(`Эндпоинт ${endpoint} недоступен, пробуем ${fallbackEndpoint}`);
            const fallbackResponse = await fetch(`${apiBase}${fallbackEndpoint}`, {
                credentials: 'include'
            });

            if (fallbackResponse.ok) {
                movies = await fallbackResponse.json();
                console.log(`Загружено ${movies.length} фильмов с fallback эндпоинта`);

                // Применяем фильтрацию на клиенте
                movies = filterMoviesOnClient(movies, endpoint);
            } else {
                throw new Error(`Fallback также не сработал: ${fallbackResponse.status}`);
            }
        } else {
            throw new Error(`Ошибка HTTP: ${response.status}`);
        }

        displayMovies(movies, container);

    } catch (error) {
        console.error(`Ошибка загрузки фильмов с ${endpoint}:`, error);
        container.innerHTML = '<p>Не удалось загрузить фильмы. Попробуйте позже.</p>';
    }
}

// Функция для фильтрации фильмов на клиенте
function filterMoviesOnClient(movies, endpoint) {
    const currentYear = new Date().getFullYear();

    switch(endpoint) {
        case '/movies/popular':
            return movies
                .filter(movie => (movie.avgRating || 0) > 4.0)
                .sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0))
                .slice(0, 10);

        case '/movies/new':
            return movies
                .filter(movie => movie.releaseYear === currentYear)
                .sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0))
                .slice(0, 10);

        case '/movies/top-rated':
            return movies
                .filter(movie => movie.avgRating != null)
                .sort((a, b) => b.avgRating - a.avgRating)
                .slice(0, 10);

        case '/movies/recommended':
            return movies
                .filter(movie => (movie.avgRating || 0) > 3.5)
                .sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0))
                .slice(0, 8);

        default:
            return movies;
    }
}

// Функция отображения фильмов в контейнере
function displayMovies(movies, container) {
    if (!container) return;

    container.innerHTML = '';

    if (!movies || !movies.length) {
        container.innerHTML = '<p>Фильмы не найдены.</p>';
        return;
    }

    movies.forEach(movie => {
        const card = createMovieCard(movie);
        container.appendChild(card);
    });
}

// Загрузка всех фильмов для кэширования
async function loadAllMovies() {
    try {
        const response = await fetch(`${apiBase}/movies`, {
            credentials: 'include'
        });

        if (response.ok) {
            allMovies = await response.json();
            console.log(`Загружено ${allMovies.length} фильмов для кэширования`);
        }
    } catch (error) {
        console.error('Ошибка загрузки всех фильмов для кэширования:', error);
    }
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

            if (userData.blocked) {
                localStorage.removeItem('email');
                updateAuthState(false);
                alert('Ваш аккаунт был заблокирован. Обратитесь к администратору.');
                return;
            }

            updateAuthState(true, userData);
            await checkAdminRedirect(userData);
        } else if (response.status === 401) {
            localStorage.removeItem('email');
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
    if (!logoutButton || !loginButton || !registerButton || !avatarContainer || !ctaSection) {
        return;
    }

    if (isAuthenticated) {
        logoutButton.classList.remove('hidden');
        loginButton.classList.add('hidden');
        registerButton.classList.add('hidden');
        avatarContainer.classList.remove('hidden');
        ctaSection.classList.add('hidden');
        updateAvatar(userData);
    } else {
        logoutButton.classList.add('hidden');
        loginButton.classList.remove('hidden');
        registerButton.classList.remove('hidden');
        avatarContainer.classList.add('hidden');
        ctaSection.classList.remove('hidden');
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
    avatarContainer.addEventListener('click', () => {
        window.location.href = '/profile';
    });
}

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

// ОСНОВНАЯ ФУНКЦИЯ ИНИЦИАЛИЗАЦИИ ВСЕХ ОБРАБОТЧИКОВ
function initializeEventHandlers() {
    // Обработчики для карточек фильмов (делегирование событий)
    if (popularContainer) {
        popularContainer.addEventListener('click', (event) => {
            const movieCard = event.target.closest('.movie-card');
            if (movieCard && movieCard.dataset.movieId) {
                window.location.href = `/movie?id=${movieCard.dataset.movieId}`;
            }
        });
    }

    if (newContainer) {
        newContainer.addEventListener('click', (event) => {
            const movieCard = event.target.closest('.movie-card');
            if (movieCard && movieCard.dataset.movieId) {
                window.location.href = `/movie?id=${movieCard.dataset.movieId}`;
            }
        });
    }

    if (actorsPreview) {
        actorsPreview.addEventListener('click', (event) => {
            const actorCard = event.target.closest('.movie-card');
            if (actorCard && actorCard.dataset.actorId) {
                window.location.href = `/actor?id=${actorCard.dataset.actorId}`;
            }
        });
    }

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

    if (searchForm) {
        searchForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const query = searchInput.value.trim();
            if (query) {
                window.location.href = `/search?query=${encodeURIComponent(query)}`;
            }
        });
    }

    initializeSearchHandlers();

    // Обработчики для фильтров
    filterButtons.forEach(button => {
        button.addEventListener('click', async () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            button.classList.add('active');
            const category = button.dataset.category;

            let endpoint = '/movies/popular';
            if (category === 'new') {
                endpoint = '/movies/new';
            } else if (category === 'top-rated') {
                endpoint = '/movies/top-rated';
            } else if (category === 'recommended') {
                endpoint = '/movies/recommended';
            }

            await fetchMovies(endpoint, popularContainer);
        });
    });

    createMobileMenu();
}

// ПОКАЗАТЬ/СКРЫТЬ ВЫПАДАЮЩИЙ СПИСОК
function showSearchDropdown() {
    if (searchDropdown) {
        searchDropdown.classList.remove('hidden');
    }
}

function hideSearchDropdown() {
    if (searchDropdown) {
        searchDropdown.classList.add('hidden');
    }
}

// ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ DOM
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM загружен, начинаем инициализацию...');

    // Сначала проверяем аутентификацию
    checkAuth().then(() => {
        // Затем инициализируем обработчики и загружаем данные
        initializeEventHandlers();

        // Загружаем все фильмы для кэширования
        loadAllMovies();

        // Загружаем данные с задержкой чтобы избежать race conditions
        setTimeout(() => {
            fetchMovies('/movies/popular', popularContainer);
            fetchMovies('/movies/new', newContainer);
            loadActorsPreview();
        }, 100);
    });
});

// ОБРАБОТЧИК ИЗМЕНЕНИЯ РАЗМЕРА ОКНА
window.addEventListener('resize', () => {
    const mobileNav = document.querySelector('.mobile-nav');
    const mobileMenuBtn = document.querySelector('.mobile-menu-button');

    if (window.innerWidth > 768) {
        if (mobileNav) {
            mobileNav.classList.remove('active');
            mobileNav.classList.add('hidden');
        }
        if (mobileMenuBtn) {
            mobileMenuBtn.style.display = 'none';
        }
    } else {
        if (mobileMenuBtn) {
            mobileMenuBtn.style.display = 'block';
        }
        if (headerNav) {
            headerNav.style.display = 'none';
        }
    }
});

window.addEventListener('load', () => {
    console.log('Страница полностью загружена');
});