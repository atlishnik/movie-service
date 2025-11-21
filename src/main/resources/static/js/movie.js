console.log('movie.js loaded');

const apiBase = '/api';

const movieDetailsContainer = document.getElementById('movieDetails');
const reviewsList = document.getElementById('reviewsList');
const addReviewBtn = document.getElementById('addReviewBtn');
const reviewForm = document.getElementById('reviewForm');
const yearSpan = document.getElementById('year');
const avatarContainer = document.getElementById('avatarContainer');
const logoutButton = document.querySelector('[data-action="logout"]');
const loginButton = document.querySelector('[data-action="login"]');
const registerButton = document.querySelector('[data-action="register"]');

let currentMovieId = null;
let currentUserReview = null;
let selectedRating = 0;

// Получаем ID фильма из URL
const urlParams = new URLSearchParams(window.location.search);
const movieId = urlParams.get('id');

if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
}

// Функция нормализации URL изображений фильмов (такая же как в index.js)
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

// Функция для проверки авторизации
function isUserAuthenticated() {
    return localStorage.getItem("email") !== null && localStorage.getItem("userId") !== null;
}

// Безопасный fetch - не вызывает выход при 401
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

        // НИКОГДА не выходим из аккаунта автоматически в этой функции
        return response;
    } catch (error) {
        console.error('Fetch failed:', error);
        throw error;
    }
}

// Загружаем детали фильма
async function loadMovieDetails() {
    if (!movieId) {
        movieDetailsContainer.innerHTML = '<p>Фильм не найден.</p>';
        return;
    }

    try {
        const response = await safeFetch(`${apiBase}/movies/${movieId}`);

        if (!response.ok) {
            throw new Error('Фильм не найден');
        }

        const movie = await response.json();
        currentMovieId = movie.movieId;
        displayMovieDetails(movie);
        await loadReviews(); // Загружаем отзывы (публичные)

        // ВАЖНО: После загрузки фильма проверяем отзыв пользователя
        await checkUserReview();
    } catch (error) {
        console.error('Ошибка загрузки фильма:', error);
        movieDetailsContainer.innerHTML = '<p>Не удалось загрузить данные о фильме.</p>';
    }
}

function displayMovieDetails(movie) {
    const genres = movie.genres ? Array.from(movie.genres).map(g => g.name).join(', ') : 'Не указаны';
    const actors = movie.actors ? Array.from(movie.actors).map(a => a.fullName).join(', ') : 'Не указаны';
    const director = movie.director ? movie.director.fullName : 'Не указан';

    // Используем ту же функцию нормализации, что и в index.js
    const posterUrl = normalizeImageUrl(movie.posterUrl, '/image/films/default-poster.jpg');

    movieDetailsContainer.innerHTML = `
        <div class="movie-detail-card">
            <div class="movie-detail-poster">
                <img src="${posterUrl}" 
                     alt="Постер фильма ${movie.title}" 
                     onerror="this.onerror=null; this.src='/image/films/default-poster.jpg'">
            </div>
            <div class="movie-detail-info">
                <h1>${movie.title}</h1>
                <div class="movie-detail-meta">
                    <div class="movie-rating-large">
                        ★ ${(movie.avgRating || 0).toFixed(1)}
                    </div>
                    <span>${movie.releaseYear || '—'}</span>
                    <span>${movie.country || '—'}</span>
                    <span>${movie.duration || '—'} мин.</span>
                </div>
                <div class="movie-detail-description">
                    <p>${movie.description || 'Описание отсутствует.'}</p>
                </div>
                <div class="movie-detail-sections">
                    <div class="detail-section">
                        <h3>Режиссер</h3>
                        <p>${director}</p>
                    </div>
                    <div class="detail-section">
                        <h3>Жанры</h3>
                        <p>${genres}</p>
                    </div>
                    <div class="detail-section">
                        <h3>Актеры</h3>
                        <p>${actors}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Загружаем отзывы для фильма
async function loadReviews() {
    try {
        const response = await safeFetch(`${apiBase}/reviews/movie/${currentMovieId}`);

        if (response.ok) {
            const reviews = await response.json();
            displayReviews(reviews);
        } else {
            console.warn('Не удалось загрузить отзывы:', response.status);
            reviewsList.innerHTML = '<p>Не удалось загрузить отзывы.</p>';
        }
    } catch (error) {
        console.error('Ошибка загрузки отзывов:', error);
        reviewsList.innerHTML = '<p>Ошибка при загрузке отзывов.</p>';
    }
}

// Отображаем список отзывов
function displayReviews(reviews) {
    if (!reviews || reviews.length === 0) {
        reviewsList.innerHTML = '<p class="no-reviews">Пока нет отзывов. Будьте первым!</p>';
        return;
    }

    reviewsList.innerHTML = reviews.map(review => `
        <div class="review-item">
            <div class="review-header">
                <div class="review-user-info">
                    <strong class="review-username">${review.userLogin || 'Анонимный пользователь'}</strong>
                    <div class="review-meta">
                        <div class="review-rating">★ ${review.rating}/5</div>
                        <div class="review-date">${new Date(review.createdAt).toLocaleDateString('ru-RU')}</div>
                    </div>
                </div>
            </div>
            ${review.reviewText ? `
                <div class="review-text">
                    ${review.reviewText}
                </div>
            ` : '<div class="review-text" style="color: #94a3b8; font-style: italic;">Пользователь не оставил текстовый отзыв</div>'}
            ${review.userId && isUserAuthenticated() && review.userId.toString() === localStorage.getItem("userId") ? `
                <div class="review-actions">
                    <button class="edit-review" data-review-id="${review.reviewId}">✏️ Редактировать</button>
                    <button class="delete-review" data-review-id="${review.reviewId}">🗑️ Удалить</button>
                </div>
            ` : ''}
        </div>
    `).join('');

    // Добавляем обработчики для кнопок редактирования и удаления
    reviewsList.querySelectorAll('.edit-review').forEach(button => {
        button.addEventListener('click', (e) => {
            const reviewId = e.target.dataset.reviewId;
            editReview(reviewId);
        });
    });

    reviewsList.querySelectorAll('.delete-review').forEach(button => {
        button.addEventListener('click', (e) => {
            const reviewId = e.target.dataset.reviewId;
            deleteReview(reviewId);
        });
    });
}

// Проверяем, есть ли у текущего пользователя отзыв на этот фильм
async function checkUserReview() {
    if (!isUserAuthenticated()) {
        currentUserReview = null;
        updateReviewButton();
        return;
    }

    try {
        const response = await safeFetch(`${apiBase}/reviews/movie/${currentMovieId}/my`);

        if (response.ok) {
            currentUserReview = await response.json();
            console.log('Отзыв пользователя найден:', currentUserReview);
        } else if (response.status === 404) {
            currentUserReview = null;
            console.log('Отзыв пользователя не найден');
        } else if (response.status === 401) {
            // 401 - неавторизован, но НЕ выходим из аккаунта
            console.log('Пользователь не авторизован для проверки отзыва');
            currentUserReview = null;
        } else {
            console.warn('Неожиданный статус при проверке отзыва:', response.status);
            currentUserReview = null;
        }
    } catch (error) {
        console.error('Ошибка проверки отзыва пользователя:', error);
        currentUserReview = null;
    } finally {
        updateReviewButton();
    }
}

// Обновляем кнопку добавления/редактирования отзыва
function updateReviewButton() {
    if (!addReviewBtn) return;

    const isAuth = isUserAuthenticated();

    if (!isAuth) {
        addReviewBtn.classList.add('hidden');
        showAuthMessage();
        return;
    }

    // Убираем сообщение об авторизации, если оно есть
    const authMessage = document.querySelector('.auth-message');
    if (authMessage) {
        authMessage.remove();
    }

    addReviewBtn.classList.remove('hidden');

    if (currentUserReview) {
        addReviewBtn.textContent = 'Изменить оценку';
        addReviewBtn.title = 'У вас уже есть оценка этого фильма';
    } else {
        addReviewBtn.textContent = 'Оценить фильм';
        addReviewBtn.title = 'Поставить оценку и написать отзыв';
    }
}

// Показать сообщение об авторизации
function showAuthMessage() {
    const reviewsHeader = document.querySelector('.reviews-header');
    if (!reviewsHeader) return;

    if (document.querySelector('.auth-message')) return;

    const authMessage = document.createElement('div');
    authMessage.className = 'auth-message';
    authMessage.innerHTML = `
        <p>Чтобы оценить фильм, необходимо войти в систему</p>
        <div class="auth-buttons">
            <button class="primary" onclick="window.location.href='/login'">Войти</button>
            <button class="secondary" onclick="window.location.href='/register'">Зарегистрироваться</button>
        </div>
    `;

    reviewsHeader.parentNode.insertBefore(authMessage, reviewsHeader.nextSibling);
}

// Показываем форму отзыва
function showReviewForm() {
    // Проверяем авторизацию перед показом формы
    if (!isUserAuthenticated()) {
        alert('Для оценки фильма необходимо войти в систему');
        window.location.href = '/login';
        return;
    }

    if (!reviewForm) return;

    reviewForm.classList.remove('hidden');
    if (addReviewBtn) {
        addReviewBtn.classList.add('hidden');
    }

    const reviewTextArea = document.getElementById('reviewText');
    if (currentUserReview) {
        selectedRating = currentUserReview.rating;
        if (reviewTextArea) {
            reviewTextArea.value = currentUserReview.reviewText || '';
        }
    } else {
        selectedRating = 0;
        if (reviewTextArea) {
            reviewTextArea.value = '';
        }
    }

    updateRatingDisplay();

    setTimeout(() => {
        initializeRatingStars();
    }, 100);
}

// Скрываем форму отзыва
function hideReviewForm() {
    if (reviewForm) {
        reviewForm.classList.add('hidden');
    }
    if (addReviewBtn) {
        addReviewBtn.classList.remove('hidden');
    }
}

// Обновляем отображение рейтинга
function updateRatingDisplay() {
    if (!reviewForm) return;

    const stars = reviewForm.querySelectorAll('.rating-stars span');
    const ratingValue = reviewForm.querySelector('.rating-value');

    if (stars.length === 0) return;

    stars.forEach((star, index) => {
        if (index < selectedRating) {
            star.textContent = '★';
            star.classList.add('active');
            star.style.color = '#facc15';
        } else {
            star.textContent = '☆';
            star.classList.remove('active');
            star.style.color = '#475569';
        }
    });

    if (ratingValue) {
        ratingValue.textContent = selectedRating > 0 ? `${selectedRating}/5` : '0/5';
    }
}

// Отправляем отзыв
async function submitReview() {
    if (!isUserAuthenticated()) {
        alert('Для оценки фильма необходимо войти в систему');
        window.location.href = '/login';
        return;
    }

    if (selectedRating === 0) {
        alert('Пожалуйста, поставьте оценку от 1 до 5 звезд');
        return;
    }

    if (!currentMovieId) {
        alert('Ошибка: ID фильма не найден');
        return;
    }

    try {
        const reviewTextArea = document.getElementById('reviewText');
        const reviewData = {
            movieId: currentMovieId,
            rating: selectedRating,
            reviewText: reviewTextArea ? reviewTextArea.value.trim() : ''
        };

        const submitBtn = document.getElementById('submitReview');
        if (submitBtn) {
            submitBtn.textContent = 'Отправка...';
            submitBtn.disabled = true;
        }

        let response;
        if (currentUserReview) {
            // Обновляем существующий отзыв
            response = await safeFetch(`${apiBase}/reviews/${currentUserReview.reviewId}`, {
                method: 'PUT',
                body: JSON.stringify(reviewData)
            });
        } else {
            // Создаем новый отзыв
            response = await safeFetch(`${apiBase}/reviews`, {
                method: 'POST',
                body: JSON.stringify(reviewData)
            });
        }

        if (response.ok) {
            const savedReview = await response.json();
            currentUserReview = savedReview;
            hideReviewForm();
            updateReviewButton();

            await Promise.all([
                loadReviews(),
                loadMovieDetails()
            ]);

            alert('Ваша оценка успешно сохранена!');
        } else {
            let errorMessage = 'Неизвестная ошибка';
            try {
                const errorText = await response.text();
                if (errorText) {
                    try {
                        const errorData = JSON.parse(errorText);
                        errorMessage = errorData.message || errorText;
                    } catch {
                        errorMessage = errorText;
                    }
                }
            } catch (e) {
                console.error('Ошибка при чтении ответа:', e);
            }

            throw new Error(errorMessage);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert(`Не удалось сохранить отзыв: ${error.message}`);
    } finally {
        const submitBtn = document.getElementById('submitReview');
        if (submitBtn) {
            submitBtn.textContent = 'Отправить оценку';
            submitBtn.disabled = false;
        }
    }
}

// Редактируем отзыв
function editReview(reviewId) {
    showReviewForm();
}

// Удаляем отзыв
async function deleteReview(reviewId) {
    if (!isUserAuthenticated()) {
        alert('Необходимо войти в систему');
        return;
    }

    if (!confirm('Вы уверены, что хотите удалить свой отзыв?')) {
        return;
    }

    try {
        const response = await safeFetch(`${apiBase}/reviews/${reviewId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            currentUserReview = null;
            await Promise.all([
                loadReviews(),
                loadMovieDetails()
            ]);
            alert('Отзыв успешно удален!');
        } else {
            let errorMessage = 'Ошибка при удалении отзыва';
            try {
                const errorText = await response.text();
                if (errorText) {
                    errorMessage = errorText;
                }
            } catch (e) {
                console.error('Ошибка при чтении ответа:', e);
            }
            throw new Error(errorMessage);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Не удалось удалить отзыв.');
    }
}

// Функции для работы с пользователем
function getCurrentUserIdSync() {
    return localStorage.getItem("userId");
}

async function checkAuth() {
    try {
        const email = localStorage.getItem("email");
        if (!email) {
            updateAuthState(false);
            return;
        }

        const response = await safeFetch(`${apiBase}/users/me/${encodeURIComponent(email)}`);

        if (response.ok) {
            const userData = await response.json();
            if (userData.id) {
                localStorage.setItem("userId", userData.id);
            }
            updateAuthState(true, userData);

            if (currentMovieId) {
                await checkUserReview();
            } else {
                updateReviewButton();
            }
        } else if (response.status === 401) {
            console.log('Сессия истекла или недействительна');
            localStorage.removeItem('email');
            localStorage.removeItem('userId');
            updateAuthState(false);
        } else {
            console.warn('Ошибка при проверке аутентификации:', response.status);
            // При ошибках сервера не очищаем localStorage, но показываем неавторизованное состояние
            updateAuthState(false);
        }
    } catch (error) {
        console.error('Ошибка проверки аутентификации:', error);
        // При сетевых ошибках не меняем состояние аутентификации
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
        updateReviewButton();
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
        this.onerror = null; // Предотвращаем бесконечный цикл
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
    console.log('Начало загрузки страницы фильма');

    try {
        // Сначала проверяем авторизацию
        await checkAuth();

        // Затем загружаем детали фильма (внутри loadMovieDetails теперь есть вызов checkUserReview)
        await loadMovieDetails();

        console.log('Страница фильма успешно загружена');
    } catch (error) {
        console.error('Ошибка при загрузке страницы фильма:', error);
    }

    // Обработчики событий
    const backButton = document.getElementById('backButton');
    if (backButton) {
        backButton.addEventListener('click', () => {
            if (document.referrer && document.referrer !== window.location.href) {
                window.history.back();
            } else {
                window.location.href = '/index';
            }
        });
    }

    if (addReviewBtn) {
        addReviewBtn.addEventListener('click', showReviewForm);
    }

    const cancelReviewBtn = document.getElementById('cancelReview');
    if (cancelReviewBtn) {
        cancelReviewBtn.addEventListener('click', hideReviewForm);
    }

    const submitReviewBtn = document.getElementById('submitReview');
    if (submitReviewBtn) {
        submitReviewBtn.addEventListener('click', submitReview);
    }

    initializeRatingStars();
});

// Инициализация звезд рейтинга
function initializeRatingStars() {
    if (!reviewForm) return;

    const stars = reviewForm.querySelectorAll('.rating-stars span');
    if (stars.length === 0) {
        setTimeout(initializeRatingStars, 100);
        return;
    }

    stars.forEach(star => {
        const newStar = star.cloneNode(true);
        star.parentNode.replaceChild(newStar, star);

        newStar.addEventListener('click', () => {
            selectedRating = parseInt(newStar.dataset.rating);
            updateRatingDisplay();
        });

        newStar.addEventListener('mouseenter', () => {
            const rating = parseInt(newStar.dataset.rating);
            const allStars = reviewForm.querySelectorAll('.rating-stars span');
            allStars.forEach((s, index) => {
                if (index < rating) {
                    s.style.color = '#facc15';
                } else {
                    s.style.color = '#475569';
                }
            });
        });
    });

    const starsContainer = reviewForm.querySelector('.rating-stars');
    if (starsContainer) {
        starsContainer.addEventListener('mouseleave', () => {
            updateRatingDisplay();
        });
    }
}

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