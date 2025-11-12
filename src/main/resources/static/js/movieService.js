// Файл с основной логикой приложения

class MovieService {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    createMovieCard(movie) {
        const card = document.createElement('div');
        card.className = 'movie-card';

        const placeholderImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQ1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMzYyMzQ4Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0iI2FkOTJjOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPk5ldHQgbsO2IGxlaWFkbcO8cDwvdGV4dD48L3N2Zz4=';

        card.innerHTML = `
        <div class="movie-poster" 
             style="background-image: url('${movie.posterUrl || placeholderImage}')"
             data-alt="Постер фильма ${movie.title}"
<!--             onerror="this.style.backgroundImage='url(\'${placeholderImage}\')'">-->
        </div>
        <div class="movie-info">
            <div>
                <p class="movie-title">${movie.title}</p>
                <p class="movie-meta">
                    ${movie.releaseYear || 'Н/Д'} · ★ ${movie.avgRating?.toFixed(1) || '0.0'}
                </p>
            </div>
            <button class="movie-button view-movie-btn" data-movie-id="${movie.movieId}">
                <span class="truncate">Смотреть</span>
            </button>
        </div>
    `;

        return card;
    }
    /**
     * Инициализация приложения
     */
    async init() {
        await this.checkAuthStatus();
        this.setupEventListeners();
    }

    /**
     * Проверка статуса авторизации
     */
    async checkAuthStatus() {
        const token = localStorage.getItem('authToken');
        if (token) {
            try {
                this.currentUser = await userAPI.getCurrentUser();
                this.updateUIForLoggedInUser();
            } catch (error) {
                console.error('Auth check failed:', error);
                localStorage.removeItem('authToken');
            }
        }
    }

    /**
     * Обновление интерфейса для авторизованного пользователя
     */
    updateUIForLoggedInUser() {
        const registerBtn = document.getElementById('registerBtn');
        const loginBtn = document.getElementById('loginBtn');
        const userAvatar = document.getElementById('userAvatar');

        if (this.currentUser) {
            registerBtn.classList.add('hidden');
            loginBtn.innerHTML = `<span class="truncate">${this.currentUser.login}</span>`;
            userAvatar.classList.remove('hidden');

            if (this.currentUser.avatarUrl) {
                userAvatar.style.backgroundImage = `url('${this.currentUser.avatarUrl}')`;
            }
        }
    }

    /**
     * Загрузка и отображение главного фильма
     */
    async loadFeaturedMovie() {
        try {
            const movies = await movieAPI.getAllMovies();
            if (movies.length > 0) {
                const featuredMovie = movies[0]; // Первый фильм как featured
                this.displayFeaturedMovie(featuredMovie);
            }
        } catch (error) {
            console.error('Failed to load featured movie:', error);
        }
    }

    /**
     * Отображение главного фильма в герой-секции
     */
    displayFeaturedMovie(movie) {
        const heroSection = document.getElementById('heroSection');
        const heroTitle = document.getElementById('heroTitle');
        const heroDescription = document.getElementById('heroDescription');
        const heroButton = document.getElementById('heroButton');

        if (movie.posterUrl) {
            heroSection.style.backgroundImage = `url('${movie.posterUrl}')`;
        }

        heroTitle.textContent = movie.title;
        heroDescription.textContent = movie.description || 'Описание фильма скоро будет добавлено.';

        heroButton.onclick = () => {
            window.location.href = `/movie/${movie.movieId}`;
        };
    }

    /**
     * Загрузка популярных фильмов (по рейтингу)
     */
    async loadPopularMovies() {
        try {
            const movies = await movieAPI.getAllMovies();
            const popularMovies = movies
                .sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0))
                .slice(0, 4);

            this.displayMovieSection('popularMovies', popularMovies);
        } catch (error) {
            console.error('Failed to load popular movies:', error);
        }
    }

    /**
     * Загрузка новых релизов (по году выпуска)
     */
    async loadNewReleases() {
        try {
            const movies = await movieAPI.getAllMovies();
            const newReleases = movies
                .sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0))
                .slice(0, 4);

            this.displayMovieSection('newReleases', newReleases);
        } catch (error) {
            console.error('Failed to load new releases:', error);
        }
    }

    /**
     * Отображение секции с фильмами
     */
    displayMovieSection(sectionId, movies) {
        const section = document.getElementById(sectionId);
        section.innerHTML = '';

        movies.forEach(movie => {
            const movieCard = this.createMovieCard(movie);
            section.appendChild(movieCard);
        });
    }

    /**
     * Создание карточки фильма
     */
    createMovieCard(movie) {
        const card = document.createElement('div');
        card.className = 'movie-card';

        card.innerHTML = `
            <div class="movie-poster" 
<!--                 style="background-image: url('${movie.posterUrl || '/images/placeholder-movie.jpg'}')"-->
                 data-alt="Постер фильма ${movie.title}">
            </div>
            <div class="movie-info">
                <div>
                    <p class="movie-title">${movie.title}</p>
                    <p class="movie-meta">
                        ${movie.releaseYear || 'Н/Д'} · ★ ${movie.avgRating?.toFixed(1) || '0.0'}
                    </p>
                </div>
                <button class="movie-button view-movie-btn" data-movie-id="${movie.movieId}">
                    <span class="truncate">Смотреть</span>
                </button>
            </div>
        `;

        return card;
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventListeners() {
        // Поиск
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.performSearch(searchInput.value);
            }
        });

        // Кнопки авторизации
        document.getElementById('registerBtn').addEventListener('click', () => {
            window.location.href = '/register';
        });

        document.getElementById('loginBtn').addEventListener('click', () => {
            if (!this.currentUser) {
                window.location.href = '/login';
            } else {
                window.location.href = '/profile';
            }
        });

        // Кнопки просмотра фильмов (делегирование)
        document.addEventListener('click', (e) => {
            if (e.target.closest('.view-movie-btn')) {
                const movieId = e.target.closest('.view-movie-btn').getAttribute('data-movie-id');
                window.location.href = `/movie/${movieId}`;
            }
        });
    }

    /**
     * Выполнение поиска
     */
    performSearch(query) {
        if (query.trim()) {
            window.location.href = `/search?query=${encodeURIComponent(query)}`;
        }
    }
}