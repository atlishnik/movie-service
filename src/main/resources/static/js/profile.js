const apiBase = '/api';

let currentUser = null;
let ratedMovies = [];

// Элементы DOM
const avatarPreview = document.getElementById('avatarPreview');
const avatarUpload = document.getElementById('avatarUpload');
const userLogin = document.getElementById('userLogin');
const userEmail = document.getElementById('userEmail');
const currentPassword = document.getElementById('currentPassword');
const newPassword = document.getElementById('newPassword');
const confirmPassword = document.getElementById('confirmPassword');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const cancelProfileBtn = document.getElementById('cancelProfileBtn');
const ratedMoviesCount = document.getElementById('ratedMoviesCount');
const averageRating = document.getElementById('averageRating');
const ratedMoviesGrid = document.getElementById('ratedMoviesGrid');
const ratedMoviesInfo = document.getElementById('ratedMoviesInfo');
const avatarContainer = document.getElementById('avatarContainer');
const logoutButton = document.querySelector('[data-action="logout"]');

// Инициализация - загружаем данные сразу
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Начало загрузки профиля...');

    // Показываем индикатор загрузки
    showLoadingState();

    try {
        // Сначала проверяем авторизацию
        const isAuthenticated = await checkAuth();

        if (isAuthenticated) {
            console.log('Пользователь авторизован, загружаем данные...');

            // Загружаем профиль пользователя
            await loadUserProfile();

            // Затем загружаем оцененные фильмы
            await loadRatedMovies();

            console.log('Все данные профиля загружены');
        } else {
            console.log('Пользователь не авторизован');
            window.location.href = '/login';
        }
    } catch (error) {
        console.error('Критическая ошибка при загрузке профиля:', error);
        showMessage('Ошибка загрузки профиля', 'error');
    } finally {
        // Убираем индикатор загрузки
        hideLoadingState();
    }

    // Обработчики
    if (avatarUpload) {
        avatarUpload.addEventListener('change', handleAvatarUpload);
    }

    if (saveProfileBtn) {
        saveProfileBtn.addEventListener('click', saveProfile);
    }

    if (cancelProfileBtn) {
        cancelProfileBtn.addEventListener('click', resetForm);
    }

    if (logoutButton) {
        logoutButton.addEventListener('click', logout);
    }
});

// Показ состояния загрузки
function showLoadingState() {
    if (userLogin) userLogin.placeholder = 'Загрузка...';
    if (userEmail) userEmail.placeholder = 'Загрузка...';
    if (avatarPreview) {
        avatarPreview.style.opacity = '0.5';
        avatarPreview.style.filter = 'blur(2px)';
    }
    if (ratedMoviesGrid) {
        ratedMoviesGrid.innerHTML = '<div style="text-align: center; padding: 2rem; color: rgba(226, 232, 240, 0.7);">Загрузка...</div>';
    }
}

// Скрытие состояния загрузки
function hideLoadingState() {
    if (avatarPreview) {
        avatarPreview.style.opacity = '1';
        avatarPreview.style.filter = 'none';
    }
}

// Проверка аутентификации
async function checkAuth() {
    try {
        const email = localStorage.getItem("email");
        if (!email) {
            window.location.href = '/login';
            return false;
        }

        const response = await fetch(`${apiBase}/users/me/${encodeURIComponent(email)}`, {
            method: 'GET',
            credentials: 'include'
        });

        if (response.ok) {
            currentUser = await response.json();
            updateAuthState(true, currentUser);
            return true;
        } else {
            window.location.href = '/login';
            return false;
        }
    } catch (error) {
        console.error('Ошибка проверки аутентификации:', error);
        window.location.href = '/login';
        return false;
    }
}

// Обновление состояния авторизации
function updateAuthState(isAuthenticated, userData = null) {
    if (isAuthenticated && userData) {
        if (avatarContainer) {
            avatarContainer.classList.remove('hidden');
            updateAvatar(userData);
        }
        if (logoutButton) {
            logoutButton.classList.remove('hidden');
        }
    }
}

// Обновление аватара в хедере
function updateAvatar(userData) {
    if (!userData || !avatarContainer) return;

    let avatarImg = avatarContainer.querySelector('img');
    if (!avatarImg) {
        avatarImg = document.createElement('img');
        avatarImg.className = 'avatar-image';
        avatarContainer.appendChild(avatarImg);
    }

    // ИСПРАВЛЕННЫЙ ПУТЬ - используем normalizeAvatarUrl
    const avatarUrl = normalizeAvatarUrl(userData.avatarUrl, '/image/avatars/default-avatar.png');

    avatarImg.src = avatarUrl;
    avatarImg.alt = `Аватар пользователя ${userData.login || 'Пользователь'}`;
    avatarImg.title = userData.login || 'Пользователь';

    // Обработчик ошибки загрузки аватара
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

// Загрузка профиля пользователя
async function loadUserProfile() {
    if (!currentUser) {
        await checkAuth();
    }

    if (currentUser && userLogin && userEmail && avatarPreview) {
        // Заполняем поля сразу
        userLogin.value = currentUser.login || '';
        userLogin.placeholder = 'Введите логин';

        userEmail.value = currentUser.email || '';
        userEmail.placeholder = 'Email';

        // Загружаем аватар с нормализацией URL
        const avatarUrl = normalizeAvatarUrl(currentUser.avatarUrl, '/image/avatars/default-avatar.png');
        avatarPreview.src = avatarUrl;
        avatarPreview.onerror = function() {
            this.src = '/image/avatars/default-avatar.png';
            this.onerror = null;
        };

        console.log('Профиль загружен:', currentUser.login);
    } else if (!currentUser) {
        if (userLogin) {
            userLogin.value = '';
            userLogin.placeholder = 'Пользователь не найден';
            userLogin.disabled = true;
        }
    }
}

// Загрузка оцененных фильмов
async function loadRatedMovies() {
    console.log('Текущий пользователь:', currentUser);
    console.log('ID пользователя:', currentUser?.id);

    try {
        if (!currentUser || !currentUser.id) {
            console.log('Пользователь не загружен');
            displayRatedMovies([]);
            updateStats([]);
            return;
        }

        console.log('Загрузка отзывов пользователя с ID:', currentUser.id);

        // Используем endpoint с userId вместо сессии
        const response = await fetch(`${apiBase}/reviews/user/${currentUser.id}`, {
            credentials: 'include'
        });

        console.log('Ответ от /reviews/user/{userId}:', response.status);

        if (response.ok) {
            const reviews = await response.json();
            console.log('Получены отзывы:', reviews);

            if (!reviews || reviews.length === 0) {
                console.log('У пользователя нет отзывов');
                displayRatedMovies([]);
                updateStats([]);
                return;
            }

            // Получаем информацию о фильмах параллельно
            const moviePromises = reviews.map(async (review) => {
                try {
                    console.log(`Загрузка фильма с ID: ${review.movieId}`);
                    const movieResponse = await fetch(`${apiBase}/movies/${review.movieId}`, {
                        credentials: 'include'
                    });

                    if (movieResponse.ok) {
                        const movie = await movieResponse.json();
                        return {
                            ...movie,
                            userRating: review.rating,
                            reviewDate: review.createdAt
                        };
                    } else {
                        console.warn(`Фильм с ID ${review.movieId} не найден:`, movieResponse.status);
                        return null;
                    }
                } catch (error) {
                    console.error(`Ошибка загрузки фильма ${review.movieId}:`, error);
                    return null;
                }
            });

            const movies = await Promise.all(moviePromises);
            const validMovies = movies.filter(m => m !== null);

            console.log('Загружено фильмов:', validMovies.length);
            console.log('Данные фильмов:', validMovies);

            // Сохраняем в глобальную переменную для использования в статистике
            ratedMovies = validMovies;

            displayRatedMovies(validMovies);
            updateStats(reviews); // Передаем отзывы для статистики
        } else {
            console.error('Ошибка загрузки отзывов:', response.status);
            displayRatedMovies([]);
            updateStats([]);
        }
    } catch (error) {
        console.error('Ошибка загрузки оцененных фильмов:', error);
        displayRatedMovies([]);
        updateStats([]);
    }
}

// Функция для нормализации URL аватаров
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

    if (url.startsWith('/') && !url.startsWith('/image/')) {
        return '/image' + url;
    }

    if (!url.startsWith('/')) {
        return '/image/avatars/' + url;
    }

    return defaultImage;
}

// Функция для нормализации URL постеров фильмов
function normalizePosterUrl(url, defaultImage = '/image/films/default-poster.jpg') {
    if (!url || url === 'null' || url === 'undefined' || url.trim() === '') {
        return defaultImage;
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }

    if (url.startsWith('/image/')) {
        return url;
    }

    if (url.startsWith('/') && !url.startsWith('/image/')) {
        return '/image' + url;
    }

    if (!url.startsWith('/')) {
        return '/image/films/' + url;
    }

    return defaultImage;
}

// Отображение оцененных фильмов
function displayRatedMovies(movies) {
    if (!ratedMoviesGrid) return;

    console.log('Отображение фильмов:', movies);

    // Обновляем счетчик в статистике (на всякий случай)
    if (ratedMoviesCount) {
        ratedMoviesCount.textContent = movies.length;
    }

    if (movies.length === 0) {
        ratedMoviesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <div class="empty-state-icon" style="font-size: 3rem; margin-bottom: 1rem;">🎬</div>
                <h3 style="color: #e2e8f0; margin-bottom: 0.5rem;">Пока нет оцененных фильмов</h3>
                <p style="color: #94a3b8; margin-bottom: 1.5rem;">Начните оценивать фильмы, чтобы они появились здесь</p>
                <a href="index" class="primary" style="display: inline-block; margin-top: 1rem; padding: 0.75rem 1.5rem; text-decoration: none;">Перейти к фильмам</a>
            </div>
        `;
        if (ratedMoviesInfo) {
            ratedMoviesInfo.textContent = '';
        }
        return;
    }

    // Обновляем информацию о количестве
    if (ratedMoviesInfo) {
        const countText = movies.length === 1 ? 'фильм' :
            movies.length < 5 ? 'фильма' : 'фильмов';
        ratedMoviesInfo.textContent = `Всего: ${movies.length} ${countText}`;
    }

    // Сортируем фильмы по дате отзыва (новые первыми)
    const sortedMovies = movies.sort((a, b) =>
        new Date(b.reviewDate || 0) - new Date(a.reviewDate || 0)
    );

    // Отображаем фильмы
    ratedMoviesGrid.innerHTML = sortedMovies.map(movie => {
        const genres = movie.genres ?
            (Array.isArray(movie.genres) ?
                movie.genres.map(g => g.name || g).join(', ') :
                String(movie.genres)) :
            'Жанр не указан';

        // Используем normalizePosterUrl для корректного пути
        const posterUrl = normalizePosterUrl(movie.posterUrl, '/image/films/default-poster.jpg');
        const userRating = movie.userRating ? `⭐ ${movie.userRating}/5` : '⭐ 0/5';
        const releaseYear = movie.releaseYear || '—';
        const movieId = movie.movieId || movie.id;

        return `
            <article class="movie-card" data-movie-id="${movieId}" style="cursor: pointer;">
                <img class="movie-poster" src="${posterUrl}" alt="Постер ${movie.title}" 
                     onerror="this.onerror=null; this.src='/image/films/default-poster.jpg'">
                <div class="movie-body">
                    <h3 class="movie-title">${movie.title || 'Без названия'}</h3>
                    <div class="movie-meta">
                        <span>${releaseYear}</span>
                        <span>${genres.split(',')[0] || 'Жанр не указан'}</span>
                    </div>
                    <div class="movie-rating">
                        ${userRating}
                    </div>
                </div>
            </article>
        `;
    }).join('');

    // Добавляем обработчики клика
    ratedMoviesGrid.querySelectorAll('.movie-card').forEach(card => {
        card.addEventListener('click', () => {
            const movieId = card.dataset.movieId;
            if (movieId) {
                window.location.href = `/movie?id=${movieId}`;
            }
        });
    });
}

// Обновление статистики
function updateStats(reviews) {
    if (!averageRating || !ratedMoviesCount) return;

    console.log('Обновление статистики для отзывов:', reviews);

    if (!reviews || reviews.length === 0) {
        averageRating.textContent = '—';
        ratedMoviesCount.textContent = '0';
        return;
    }

    // Обновляем количество фильмов
    const moviesCount = reviews.length;
    ratedMoviesCount.textContent = moviesCount;

    // Вычисляем среднюю оценку
    const ratings = reviews.map(review => review.rating);
    console.log('Рейтинги для статистики:', ratings);

    if (ratings.length > 0) {
        const totalRating = ratings.reduce((a, b) => a + b, 0);
        const avg = (totalRating / ratings.length).toFixed(1);
        averageRating.textContent = `${avg}`;
        console.log(`Средняя оценка: ${avg} (из ${ratings.length} оценок)`);
    } else {
        averageRating.textContent = '—';
    }
}

// Загрузка аватара
function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Проверяем тип файла
    if (!file.type.startsWith('image/')) {
        showMessage('Выберите файл изображения', 'error');
        return;
    }

    // Проверяем размер файла (макс 5MB)
    if (file.size > 5 * 1024 * 1024) {
        showMessage('Размер файла не должен превышать 5MB', 'error');
        return;
    }

    // Показываем превью
    const reader = new FileReader();
    reader.onload = function(e) {
        avatarPreview.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// Сохранение профиля
async function saveProfile() {
    if (!currentUser) {
        showMessage('Ошибка: пользователь не найден', 'error');
        return;
    }

    const login = userLogin.value.trim();
    if (!login) {
        showMessage('Логин не может быть пустым', 'error');
        return;
    }

    const password = newPassword.value;
    const confirm = confirmPassword.value;

    if (password && password !== confirm) {
        showMessage('Пароли не совпадают', 'error');
        return;
    }

    if (password && password.length < 6) {
        showMessage('Пароль должен содержать минимум 6 символов', 'error');
        return;
    }

    try {
        saveProfileBtn.disabled = true;
        saveProfileBtn.textContent = 'Сохранение...';

        let newAvatarFileName = null;

        // Если выбран новый файл аватара, сначала загружаем его
        if (avatarUpload.files.length > 0) {
            const avatarFile = avatarUpload.files[0];

            // Проверяем тип файла
            if (!avatarFile.type.startsWith('image/')) {
                throw new Error('Файл должен быть изображением');
            }

            // Проверяем размер файла (макс 5MB)
            if (avatarFile.size > 5 * 1024 * 1024) {
                throw new Error('Размер файла не должен превышать 5MB');
            }

            // Создаем FormData для загрузки файла
            const formData = new FormData();
            formData.append('file', avatarFile);
            formData.append('userId', currentUser.id.toString());

            console.log('Начинаем загрузку аватара...');

            const uploadResponse = await fetch(`${apiBase}/users/upload-avatar`, {
                method: 'POST',
                credentials: 'include',
                body: formData
            });

            if (!uploadResponse.ok) {
                const errorText = await uploadResponse.text();
                let errorData;
                try {
                    errorData = JSON.parse(errorText);
                } catch {
                    errorData = { error: errorText || 'Неизвестная ошибка' };
                }
                throw new Error(errorData.error || `Ошибка загрузки: ${uploadResponse.status}`);
            }

            const uploadResult = await uploadResponse.json();
            console.log('Аватар загружен:', uploadResult);

            newAvatarFileName = uploadResult.fileName;
        }

        // Подготовка данных для обновления
        const updateData = {
            login: login,
            email: currentUser.email,
            about: currentUser.about || '',
            role: currentUser.role,
            blocked: currentUser.blocked || false
        };

        // Если аватар был загружен, добавляем его имя файла
        if (newAvatarFileName) {
            updateData.avatarUrl = newAvatarFileName;
        }

        console.log('Отправляем данные для обновления:', updateData);

        // Обновляем данные пользователя
        const response = await fetch(`${apiBase}/users/${currentUser.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify(updateData)
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { message: errorText || 'Неизвестная ошибка' };
            }
            throw new Error(errorData.message || `Ошибка HTTP: ${response.status}`);
        }

        // Обновляем данные пользователя
        const updatedUser = await response.json();
        currentUser = updatedUser;

        console.log('Профиль обновлен:', updatedUser);

        // Обновляем email в localStorage
        if (updatedUser.email) {
            localStorage.setItem('email', updatedUser.email);
        }

        showMessage('Профиль успешно обновлен', 'success');

        // Обновляем аватар в хедере
        updateAvatar(updatedUser);

        // Обновляем превью аватара
        if (updatedUser.avatarUrl) {
            const normalizedUrl = normalizeAvatarUrl(updatedUser.avatarUrl, '/image/avatars/default-avatar.png');
            avatarPreview.src = normalizedUrl;
            console.log('Обновлен аватар:', normalizedUrl);
        } else {
            avatarPreview.src = '/image/avatars/default-avatar.png';
        }

        // Очищаем поля паролей и загрузки файла
        currentPassword.value = '';
        newPassword.value = '';
        confirmPassword.value = '';
        avatarUpload.value = '';

    } catch (error) {
        console.error('Ошибка сохранения профиля:', error);
        showMessage(`Ошибка сохранения: ${error.message}`, 'error');
    } finally {
        saveProfileBtn.disabled = false;
        saveProfileBtn.textContent = 'Сохранить изменения';
    }
}

// Сброс формы
function resetForm() {
    loadUserProfile();
    currentPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    avatarUpload.value = '';

    if (currentUser && currentUser.avatarUrl) {
        avatarPreview.src = normalizeAvatarUrl(currentUser.avatarUrl, '/image/avatars/default-avatar.png');
    } else {
        avatarPreview.src = '/image/avatars/default-avatar.png';
    }
}

// Показ сообщений
function showMessage(text, type = 'info') {
    // Удаляем предыдущие сообщения
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());

    const message = document.createElement('div');
    message.className = `message ${type}`;
    message.textContent = text;

    const container = document.querySelector('.account-container');
    if (container) {
        container.insertBefore(message, container.firstChild);
    }

    // Автоматически удаляем сообщение через 5 секунд
    setTimeout(() => {
        message.remove();
    }, 5000);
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