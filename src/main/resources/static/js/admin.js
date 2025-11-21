const apiBase = '/api';

let currentUsers = [];
let currentMovies = [];
let currentEditingUserId = null;
let currentActors = [];

// Функция нормализации URL изображений (такая же как в index.js)
function normalizeImageUrl(url, defaultImage = '/image/films/default-poster.jpg') {
    if (!url || url === 'null' || url === 'undefined' || url.trim() === '') {
        return defaultImage;
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }

    if (url.startsWith('/image/')) {
        return url;
    }

    // Если это просто имя файла (новый формат), добавляем соответствующий путь
    if (!url.includes('/')) {
        if (defaultImage.includes('actors')) {
            return '/image/actors/' + url;
        } else if (defaultImage.includes('films')) {
            return '/image/films/' + url;
        } else {
            return '/image/' + url;
        }
    }

    return '/image/' + url;
}

function checkCookies() {
    console.log('Current cookies:', document.cookie);
    // Проверим конкретно JWT cookie
    const jwtCookie = document.cookie.split('; ').find(row => row.startsWith('jwt='));
    console.log('JWT cookie:', jwtCookie);
}

// Инициализация загрузки файлов при загрузке DOM
document.addEventListener('DOMContentLoaded', function() {
    checkCookies();
    initializeTabs();
    checkAdminAuth();
    setupFileUpload();

    // Обработчик выхода
    const logoutButton = document.querySelector('[data-action="logout"]');
    if (logoutButton) {
        logoutButton.addEventListener('click', logout);
    }

    // Обработчики поиска
    const userSearch = document.getElementById('userSearch');
    if (userSearch) {
        userSearch.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchUsers();
            }
        });
    }
});

// Инициализация вкладок
function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            switchTab(tabName);
        });
    });
}

// Переключение вкладок
function switchTab(tabName) {
    // Деактивируем все кнопки вкладок
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });

    // Деактивируем все вкладки
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.remove('active');
    });

    // Активируем выбранную вкладку
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');

    // Загружаем данные для вкладки
    switch(tabName) {
        case 'users':
            loadUsers();
            break;
        case 'movies':
            loadMovies();
            break;
        case 'genres':
            loadGenres();
            break;
        case 'logs':
            loadLogs();
            break;
        case 'actors':
            loadActors();
            break;
    }
}

// Функция загрузки актёров
async function loadActors() {
    try {
        console.log('Loading actors...');
        const response = await fetch(`${apiBase}/actors`, {
            credentials: 'include'
        });

        if (response.ok) {
            const actors = await response.json();
            console.log('Actors loaded:', actors);
            currentActors = actors;
            populateActorsGrid(actors);
        } else {
            console.error('Failed to load actors:', response.status);
            showNotification('Ошибка загрузки актёров', 'error');
            populateActorsGrid([]);
        }
    } catch (error) {
        console.error('Ошибка загрузки актёров:', error);
        showNotification('Не удалось загрузить актёров', 'error');
        populateActorsGrid([]);
    }
}

// Функция отображения актёров
function populateActorsGrid(actors) {
    const grid = document.getElementById('actorsGrid');
    if (!grid) {
        console.error('Actors grid not found');
        return;
    }

    grid.innerHTML = '';

    if (!actors || actors.length === 0) {
        grid.innerHTML = '<div class="text-center p-2">Актёры не найдены</div>';
        return;
    }

    actors.forEach(actor => {
        const card = document.createElement('div');
        card.className = 'actor-card';

        const birthDate = actor.birthDate ? new Date(actor.birthDate).toLocaleDateString('ru-RU') : 'Не указана';
        const country = actor.country || 'Не указана';

        card.innerHTML = `
            <h4>${actor.fullName || 'Без имени'}</h4>
            <p class="mb-2">${birthDate} • ${country}</p>
            <div class="action-buttons mt-2">
                <button class="action-button secondary" onclick="editActor(${actor.actorId})">Редактировать</button>
                <button class="action-button danger" onclick="deleteActor(${actor.actorId})">Удалить</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Функция показа модального окна добавления актёра
function showAddActorModal() {
    resetActorModal();
    showModal('addActorModal');
}

// Функция добавления нового актёра
async function addNewActor() {
    const fullName = document.getElementById('actorFullName').value.trim();
    const birthDate = document.getElementById('actorBirthDate').value;
    const country = document.getElementById('actorCountry').value.trim();
    const photoFileInput = document.getElementById('actorPhotoFile');

    if (!fullName) {
        showNotification('Введите ФИО актёра', 'error');
        return;
    }

    const actorData = {
        fullName: fullName,
        birthDate: birthDate || null,
        country: country || null,
        photoUrl: null
    };

    try {
        // Если выбран файл, загружаем его
        if (photoFileInput && photoFileInput.files[0]) {
            const uploadResult = await uploadFile(photoFileInput.files[0], 'actor');
            actorData.photoUrl = uploadResult.fileName; // Сохраняем только имя файла
        }

        const response = await fetch(`${apiBase}/actors/dto`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(actorData)
        });

        if (response.ok) {
            showNotification('Актёр успешно добавлен', 'success');
            closeModal('addActorModal');
            document.getElementById('actorForm').reset();
            resetActorModal();
            await loadActors();
        } else {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { message: errorText || 'Неизвестная ошибка' };
            }
            throw new Error(errorData.message || `Ошибка HTTP: ${response.status}`);
        }
    } catch (error) {
        console.error('Ошибка добавления актёра:', error);
        showNotification(`Не удалось добавить актёра: ${error.message}`, 'error');
    }
}

// Функция сброса модального окна актёра
function resetActorModal() {
    const form = document.getElementById('actorForm');
    if (form) {
        form.reset();
    }
}

// Функция удаления актёра
async function deleteActor(actorId) {
    if (!confirm('Вы уверены, что хотите удалить этого актёра?')) {
        return;
    }

    try {
        const response = await fetch(`${apiBase}/actors/${actorId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        if (response.ok) {
            showNotification('Актёр удален', 'success');
            await loadActors();
        } else {
            throw new Error('Ошибка удаления актёра');
        }
    } catch (error) {
        console.error('Ошибка удаления актёра:', error);
        showNotification('Не удалось удалить актёра', 'error');
    }
}

// Функция редактирования актёра
async function editActor(actorId) {
    try {
        const response = await fetch(`${apiBase}/actors/${actorId}`, {
            credentials: 'include'
        });

        if (response.ok) {
            const actor = await response.json();
            showEditActorModal(actor);
        } else {
            throw new Error('Не удалось загрузить данные актёра');
        }
    } catch (error) {
        console.error('Ошибка загрузки актёра:', error);
        showNotification('Не удалось загрузить данные актёра', 'error');
    }
}

// Функция показа модального окна редактирования актёра
function showEditActorModal(actor) {
    resetActorModal();

    // Заполняем форму данными актёра
    document.getElementById('actorFullName').value = actor.fullName || '';

    if (actor.birthDate) {
        const birthDate = new Date(actor.birthDate);
        const formattedDate = birthDate.toISOString().split('T')[0];
        document.getElementById('actorBirthDate').value = formattedDate;
    } else {
        document.getElementById('actorBirthDate').value = '';
    }

    document.getElementById('actorCountry').value = actor.country || '';

    // Добавляем скрытое поле для ID редактируемого актёра
    let actorIdField = document.getElementById('editActorId');
    if (!actorIdField) {
        actorIdField = document.createElement('input');
        actorIdField.type = 'hidden';
        actorIdField.id = 'editActorId';
        document.getElementById('actorForm').appendChild(actorIdField);
    }
    actorIdField.value = actor.actorId;

    // Меняем заголовок модального окна
    const modalTitle = document.querySelector('#addActorModal .modal-header h3');
    if (modalTitle) {
        modalTitle.textContent = 'Редактировать актёра';
    }

    // Меняем кнопку
    const submitButton = document.querySelector('#addActorModal .modal-footer .action-button.primary');
    if (submitButton) {
        submitButton.textContent = 'Сохранить изменения';
        submitButton.onclick = updateActor;
    }

    showModal('addActorModal');
}

// Функция обновления актёра
async function updateActor() {
    const actorIdField = document.getElementById('editActorId');
    if (!actorIdField || !actorIdField.value) {
        showNotification('Ошибка: не выбран актёр для редактирования', 'error');
        return;
    }

    const actorId = actorIdField.value;
    const fullName = document.getElementById('actorFullName').value.trim();
    const birthDate = document.getElementById('actorBirthDate').value;
    const country = document.getElementById('actorCountry').value.trim();
    const photoFileInput = document.getElementById('actorPhotoFile');

    if (!fullName) {
        showNotification('Введите ФИО актёра', 'error');
        return;
    }

    const actorData = {
        fullName: fullName,
        birthDate: birthDate || null,
        country: country || null
    };

    try {
        // Если выбран новый файл, загружаем его
        if (photoFileInput && photoFileInput.files[0]) {
            const uploadResult = await uploadFile(photoFileInput.files[0], 'actor');
            actorData.photoUrl = uploadResult.fileName; // Сохраняем только имя файла
        } else {
            // Сохраняем существующее фото (не меняем)
            actorData.photoUrl = null; // Не обновляем фото, если файл не выбран
        }

        const response = await fetch(`${apiBase}/actors/dto/${actorId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(actorData)
        });

        if (response.ok) {
            showNotification('Актёр успешно обновлен', 'success');
            closeModal('addActorModal');
            resetActorModal();
            await loadActors();
        } else {
            let errorMessage = 'Неизвестная ошибка';
            try {
                const errorText = await response.text();
                let errorData;
                try {
                    errorData = JSON.parse(errorText);
                    errorMessage = errorData.message || errorData.error || errorText;
                } catch {
                    errorMessage = errorText || `Ошибка HTTP: ${response.status}`;
                }
            } catch (e) {
                errorMessage = `Ошибка HTTP: ${response.status}`;
            }
            throw new Error(errorMessage);
        }
    } catch (error) {
        console.error('Ошибка обновления актёра:', error);
        showNotification(`Не удалось обновить актёра: ${error.message}`, 'error');
    }
}

// Обновите функцию resetActorModal для обработки режима редактирования
function resetActorModal() {
    const form = document.getElementById('actorForm');
    if (form) {
        form.reset();
    }

    // Удаляем скрытое поле ID
    const actorIdField = document.getElementById('editActorId');
    if (actorIdField) {
        actorIdField.remove();
    }

    // Возвращаем заголовок
    const modalTitle = document.querySelector('#addActorModal .modal-header h3');
    if (modalTitle) {
        modalTitle.textContent = 'Добавить актёра';
    }

    // Возвращаем кнопку
    const submitButton = document.querySelector('#addActorModal .modal-footer .action-button.primary');
    if (submitButton) {
        submitButton.textContent = 'Добавить';
        submitButton.onclick = addNewActor;
    }
}

// Проверка прав администратора
async function checkAdminAuth() {
    try {
        const email = localStorage.getItem("email");
        if (!email) {
            window.location.href = '/login';
            return;
        }

        const response = await fetch(`${apiBase}/users/me/${encodeURIComponent(email)}`, {
            method: 'GET',
            credentials: 'include'
        });

        if (response.ok) {
            const userData = await response.json();
            if (userData.role !== 'ADMIN') {
                window.location.href = '/';
                return;
            }
            updateAdminAvatar(userData);
            loadAdminData();
        } else {
            window.location.href = '/login';
        }
    } catch (error) {
        console.error('Ошибка проверки прав администратора:', error);
        window.location.href = '/login';
    }
}

function updateAdminAvatar(userData) {
    const avatarContainer = document.getElementById('adminAvatarContainer');
    if (!userData || !avatarContainer) return;

    let avatarImg = avatarContainer.querySelector('img');
    if (!avatarImg) {
        avatarImg = document.createElement('img');
        avatarImg.className = 'avatar-image';
        avatarContainer.appendChild(avatarImg);
    }

    // Используем функцию нормализации для аватаров
    const avatarUrl = normalizeImageUrl(userData.avatarUrl, '/image/avatars/default-avatar.png');

    avatarImg.src = avatarUrl;
    avatarImg.alt = `Аватар администратора ${userData.login}`;
    avatarImg.title = userData.login;

    avatarImg.onerror = function() {
        this.src = '/image/avatars/default-avatar.png';
    };

    avatarContainer.style.cursor = 'pointer';
    avatarContainer.addEventListener('click', () => {
        window.location.href = '/profile';
    });
}

// Загрузка основных данных
async function loadAdminData() {
    await loadUsers();
    await loadMovies();
    updateStats();
}

// Обновленная функция загрузки файла
async function uploadFile(file, endpoint) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${apiBase}/upload/${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        body: formData
    });

    if (response.ok) {
        return await response.json();
    } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ошибка загрузки файла');
    }
}

// Обновление статистики
function updateStats() {
    document.getElementById('totalUsers').textContent = currentUsers.length;
    document.getElementById('totalMovies').textContent = currentMovies.length;
    document.getElementById('blockedUsers').textContent = currentUsers.filter(user => user.blocked).length;
    document.getElementById('reviewsToday').textContent = Math.floor(Math.random() * 20) + 5;
}

// Загрузка пользователей
async function loadUsers() {
    try {
        const response = await fetch(`${apiBase}/admin/users`, {
            credentials: 'include'
        });

        if (response.ok) {
            const users = await response.json();
            currentUsers = Array.isArray(users) ? users : [];
            populateUsersTable(currentUsers);
            updateStats();
        } else if (response.status === 403) {
            console.error('Доступ запрещен: недостаточно прав');
            showNotification('Недостаточно прав для доступа к админ-панели', 'error');
            setTimeout(() => window.location.href = '/', 2000);
        } else {
            const errorText = await response.text();
            console.error('Ошибка загрузки пользователей:', response.status, errorText);
            showNotification(`Ошибка загрузки пользователей (${response.status})`, 'error');
        }
    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        showNotification(`Не удалось загрузить пользователей: ${error.message}`, 'error');
    }
}

// Функция загрузки фильмов
async function loadMovies() {
    try {
        const response = await fetch(`${apiBase}/movies`, {
            credentials: 'include'
        });

        if (response.ok) {
            const movies = await response.json();
            currentMovies = movies;
            populateMoviesGrid(movies);
            updateStats();
        } else {
            console.error('Ошибка загрузки фильмов:', response.status);
            showNotification('Ошибка загрузки фильмов', 'error');
        }
    } catch (error) {
        console.error('Ошибка загрузки фильмов:', error);
        showNotification('Не удалось загрузить фильмы', 'error');
    }
}

// Загрузка жанров
async function loadGenres() {
    try {
        const response = await fetch(`${apiBase}/genres`, {
            credentials: 'include'
        });

        if (response.ok) {
            const genres = await response.json();
            populateGenresGrid(genres);
        } else {
            console.error('Ошибка загрузки жанров:', response.status);
            showNotification('Ошибка загрузки жанров', 'error');
        }
    } catch (error) {
        console.error('Ошибка загрузки жанров:', error);
        showNotification('Не удалось загрузить жанры', 'error');
    }
}

// Загрузка логов
async function loadLogs() {
    try {
        const demoLogs = [
            { id: 1, timestamp: new Date().toISOString(), level: 'INFO', message: 'Система запущена', user: 'system' },
            { id: 2, timestamp: new Date(Date.now() - 300000).toISOString(), level: 'WARN', message: 'Высокая нагрузка на сервер', user: 'system' },
            { id: 3, timestamp: new Date(Date.now() - 600000).toISOString(), level: 'INFO', message: 'Новый пользователь зарегистрирован', user: 'admin' },
            { id: 4, timestamp: new Date(Date.now() - 900000).toISOString(), level: 'ERROR', message: 'Ошибка базы данных', user: 'system' },
            { id: 5, timestamp: new Date(Date.now() - 1200000).toISOString(), level: 'INFO', message: 'Резервное копирование завершено', user: 'system' }
        ];
        populateLogs(demoLogs);
    } catch (error) {
        console.error('Ошибка загрузки логов:', error);
    }
}

// Заполнение таблицы пользователей
function populateUsersTable(users) {
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Пользователи не найдены</td></tr>';
        return;
    }

    users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${user.id}</td>
            <td>${user.login}</td>
            <td>${user.email}</td>
            <td><span class="role-${user.role.toLowerCase()}">${user.role}</span></td>
            <td>${formatDate(user.registrationDate)}</td>
            <td><span class="status-${user.blocked ? 'blocked' : 'active'}">${user.blocked ? 'Заблокирован' : 'Активен'}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-button secondary" onclick="editUser(${user.id})">✏️</button>
                    <button class="action-button ${user.blocked ? 'primary' : 'danger'}" onclick="toggleBlockUser(${user.id}, ${!user.blocked})">
                        ${user.blocked ? '🔓' : '🔒'}
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Функция отображения фильмов в админке
function populateMoviesGrid(movies) {
    const grid = document.getElementById('moviesGrid');
    if (!grid) return;

    grid.innerHTML = '';

    if (movies.length === 0) {
        grid.innerHTML = '<div class="text-center p-2">Фильмы не найдены</div>';
        return;
    }

    movies.slice(0, 12).forEach(movie => {
        const card = document.createElement('div');
        card.className = 'movie-card';
        card.innerHTML = `
            <h4>${movie.title}</h4>
            <p class="mb-2">${movie.releaseYear || 'Не указан'} • ${movie.duration || '?'} мин</p>
            <p style="color: #94a3b8; font-size: 0.9rem;">${movie.description ? movie.description.substring(0, 100) + '...' : 'Описание отсутствует'}</p>
            <div class="action-buttons mt-2">
                <button class="action-button secondary" onclick="editMovie(${movie.movieId})">Редактировать</button>
                <button class="action-button danger" onclick="deleteMovie(${movie.movieId})">Удалить</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Заполнение сетки жанров
function populateGenresGrid(genres) {
    const grid = document.getElementById('genresGrid');
    if (!grid) return;

    grid.innerHTML = '';

    if (genres.length === 0) {
        grid.innerHTML = '<div class="text-center p-2">Жанры не найдены</div>';
        return;
    }

    genres.forEach(genre => {
        const card = document.createElement('div');
        card.className = 'genre-card';
        card.innerHTML = `
            <h4>${genre.name}</h4>
            <div class="action-buttons mt-2">
                <button class="action-button secondary" onclick="editGenre(${genre.genreId})">Редактировать</button>
                <button class="action-button danger" onclick="deleteGenre(${genre.genreId})">Удалить</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Заполнение логов
function populateLogs(logs) {
    const container = document.getElementById('logsContent');
    if (!container) return;

    container.innerHTML = '';

    logs.forEach(log => {
        const entry = document.createElement('div');
        entry.className = `log-entry ${log.level.toLowerCase()}`;
        entry.innerHTML = `
            <div style="display: flex; justify-content: between; align-items: center; margin-bottom: 0.5rem;">
                <strong>${log.level}</strong>
                <small>${new Date(log.timestamp).toLocaleString()}</small>
            </div>
            <div>${log.message}</div>
            <small style="color: #94a3b8;">Пользователь: ${log.user}</small>
        `;
        container.appendChild(entry);
    });
}

// Поиск пользователей
function searchUsers() {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase();
    if (!searchTerm) {
        populateUsersTable(currentUsers);
        return;
    }

    const filteredUsers = currentUsers.filter(user =>
        user.login.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm)
    );
    populateUsersTable(filteredUsers);
}

// Управление модальными окнами
function showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Добавление фильма
function showAddMovieModal() {
    resetMovieModal();
    showModal('addMovieModal');
}

// Функция для обработки загрузки файла
function setupFileUpload() {
    const fileInput = document.getElementById('moviePosterFile');
    const preview = document.getElementById('posterPreview');

    if (fileInput) {
        fileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                if (!file.type.match('image.*')) {
                    showNotification('Пожалуйста, выберите файл изображения', 'error');
                    return;
                }

                if (file.size > 5 * 1024 * 1024) {
                    showNotification('Размер файла не должен превышать 5MB', 'error');
                    return;
                }

                const reader = new FileReader();
                reader.onload = function(e) {
                    preview.innerHTML = `<img src="${e.target.result}" alt="Предпросмотр постера">`;
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

// Функция добавления нового фильма
async function addNewMovie() {
    const form = document.getElementById('movieForm');
    const fileInput = document.getElementById('moviePosterFile');
    const directorName = document.getElementById('movieDirector').value.trim();
    const genresInput = document.getElementById('movieGenres').value.trim();
    const actorsInput = document.getElementById('movieActors').value.trim();
    const countriesInput = document.getElementById('movieCountries').value.trim();

    const movieData = {
        title: document.getElementById('movieTitle').value.trim(),
        description: document.getElementById('movieDescription').value.trim(),
        releaseYear: document.getElementById('movieYear').value ? parseInt(document.getElementById('movieYear').value) : null,
        duration: document.getElementById('movieDuration').value ? parseInt(document.getElementById('movieDuration').value) : null,
        country: countriesInput,
        directorName: directorName || null,
        genreNames: genresInput ? genresInput.split(',').map(g => g.trim()).filter(g => g) : [],
        actorNames: actorsInput ? actorsInput.split(',').map(a => a.trim()).filter(a => a) : []
    };

    if (!movieData.title) {
        showNotification('Введите название фильма', 'error');
        return;
    }

    try {
        let posterUrl = null;

        // Если выбран файл, загружаем его
        if (fileInput && fileInput.files[0]) {
            const uploadResult = await uploadFile(fileInput.files[0], 'poster');
            posterUrl = uploadResult.fileName; // Сохраняем только имя файла
        }

        movieData.posterUrl = posterUrl;

        const response = await fetch(`${apiBase}/movies`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(movieData)
        });

        if (response.ok) {
            showNotification('Фильм успешно добавлен', 'success');
            closeModal('addMovieModal');
            form.reset();
            document.getElementById('posterPreview').innerHTML = '';
            resetMovieModal();
            await loadMovies();
        } else {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { message: errorText || 'Неизвестная ошибка' };
            }
            throw new Error(errorData.message || `Ошибка HTTP: ${response.status}`);
        }
    } catch (error) {
        console.error('Ошибка добавления фильма:', error);
        showNotification(`Не удалось добавить фильм: ${error.message}`, 'error');
    }
}

// Управление жанрами
function showAddGenreModal() {
    showModal('addGenreModal');
}

// Добавление жанра
async function addNewGenre() {
    const name = document.getElementById('genreName').value.trim();

    if (!name) {
        showNotification('Введите название жанра', 'error');
        return;
    }

    try {
        const response = await fetch(`${apiBase}/genres`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({
                name: name
            })
        });

        if (response.ok) {
            showNotification('Жанр успешно добавлен', 'success');
            closeModal('addGenreModal');
            document.getElementById('genreForm').reset();
            await loadGenres();
        } else {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { message: errorText || 'Неизвестная ошибка' };
            }
            throw new Error(errorData.message || `Ошибка HTTP: ${response.status}`);
        }
    } catch (error) {
        console.error('Ошибка добавления жанра:', error);
        showNotification(`Не удалось добавить жанр: ${error.message}`, 'error');
    }
}

// Редактирование жанра
async function editGenre(genreId) {
    try {
        const response = await fetch(`${apiBase}/genres/${genreId}`, {
            credentials: 'include'
        });

        if (response.ok) {
            const genre = await response.json();
            document.getElementById('editGenreId').value = genre.genreId;
            document.getElementById('editGenreName').value = genre.name;
            showModal('editGenreModal');
        } else {
            throw new Error('Не удалось загрузить данные жанра');
        }
    } catch (error) {
        console.error('Ошибка загрузки жанра:', error);
        showNotification('Не удалось загрузить данные жанра', 'error');
    }
}

// Сохранение изменений жанра
async function updateGenre() {
    const genreId = document.getElementById('editGenreId').value;
    const name = document.getElementById('editGenreName').value.trim();

    if (!name) {
        showNotification('Введите название жанра', 'error');
        return;
    }

    try {
        const response = await fetch(`${apiBase}/genres/${genreId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({
                name: name
            })
        });

        if (response.ok) {
            showNotification('Жанр успешно обновлен', 'success');
            closeModal('editGenreModal');
            await loadGenres();
        } else {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { message: errorText || 'Неизвестная ошибка' };
            }
            throw new Error(errorData.message || `Ошибка HTTP: ${response.status}`);
        }
    } catch (error) {
        console.error('Ошибка обновления жанра:', error);
        showNotification(`Не удалось обновить жанр: ${error.message}`, 'error');
    }
}

// Удаление жанра
async function deleteGenre(genreId) {
    if (!confirm('Вы уверены, что хотите удалить этот жанр?')) {
        return;
    }

    try {
        const response = await fetch(`${apiBase}/genres/${genreId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        if (response.ok) {
            showNotification('Жанр удален', 'success');
            await loadGenres();
        } else {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { message: errorText || 'Неизвестная ошибка' };
            }
            throw new Error(errorData.message || `Ошибка HTTP: ${response.status}`);
        }
    } catch (error) {
        console.error('Ошибка удаления жанра:', error);
        showNotification(`Не удалось удалить жанр: ${error.message}`, 'error');
    }
}

// Просмотр логов
function refreshLogs() {
    loadLogs();
    showNotification('Логи обновлены', 'success');
}

// Редактирование пользователя
async function editUser(userId) {
    const user = currentUsers.find(u => u.id === userId);
    if (!user) {
        showNotification('Пользователь не найден', 'error');
        return;
    }

    currentEditingUserId = userId;
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUserLogin').value = user.login;
    document.getElementById('editUserEmail').value = user.email;
    document.getElementById('editUserRole').value = user.role;
    document.getElementById('editUserAbout').value = user.about || '';
    document.getElementById('editUserBlocked').checked = user.blocked || false;

    showModal('editUserModal');
}

async function saveUserChanges() {
    if (!currentEditingUserId) {
        showNotification('Ошибка: не выбран пользователь для редактирования', 'error');
        return;
    }

    const userData = {
        login: document.getElementById('editUserLogin').value,
        email: document.getElementById('editUserEmail').value,
        role: document.getElementById('editUserRole').value,
        about: document.getElementById('editUserAbout').value,
        blocked: document.getElementById('editUserBlocked').checked
    };

    if (!userData.login || !userData.email) {
        showNotification('Заполните обязательные поля', 'error');
        return;
    }

    try {
        const response = await fetch(`${apiBase}/admin/users/${currentEditingUserId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify(userData)
        });

        if (response.ok) {
            showNotification('Изменения сохранены', 'success');
            closeModal('editUserModal');
            await loadUsers();
        } else if (response.status === 403) {
            showNotification('Недостаточно прав для редактирования пользователей', 'error');
        } else {
            const errorData = await response.json().catch(() => ({ message: 'Неизвестная ошибка' }));
            throw new Error(errorData.message || 'Ошибка при сохранении');
        }
    } catch (error) {
        console.error('Ошибка сохранения пользователя:', error);
        showNotification(`Не удалось сохранить изменения: ${error.message}`, 'error');
    }
}

// Блокировка/разблокировка пользователя
async function toggleBlockUser(userId, block) {
    const user = currentUsers.find(u => u.id === userId);
    if (!user) {
        showNotification('Пользователь не найден', 'error');
        return;
    }

    const action = block ? 'заблокировать' : 'разблокировать';

    if (!confirm(`Вы уверены, что хотите ${action} пользователя ${user.login}?`)) {
        return;
    }

    try {
        const response = await fetch(`${apiBase}/admin/users/${userId}/block`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({ blocked: block })
        });

        if (response.ok) {
            showNotification(`Пользователь ${block ? 'заблокирован' : 'разблокирован'}`, 'success');
            await loadUsers();
        } else if (response.status === 403) {
            showNotification('Недостаточно прав для блокировки пользователей', 'error');
        } else {
            const errorData = await response.json().catch(() => ({ message: 'Неизвестная ошибка' }));
            throw new Error(errorData.message || 'Ошибка при изменении статуса');
        }
    } catch (error) {
        console.error('Ошибка изменения статуса пользователя:', error);
        showNotification(`Не удалось изменить статус пользователя: ${error.message}`, 'error');
    }
}

// Функция редактирования фильма
async function editMovie(movieId) {
    const movie = currentMovies.find(m => m.movieId === movieId);
    if (!movie) {
        showNotification('Фильм не найден', 'error');
        return;
    }

    // Заполняем форму редактирования
    document.getElementById('movieTitle').value = movie.title || '';
    document.getElementById('movieDescription').value = movie.description || '';
    document.getElementById('movieYear').value = movie.releaseYear || '';
    document.getElementById('movieDuration').value = movie.duration || '';
    document.getElementById('movieCountries').value = movie.country || '';

    // Сохраняем URL постера в скрытом поле
    let posterUrlField = document.getElementById('moviePosterUrl');
    if (!posterUrlField) {
        posterUrlField = document.createElement('input');
        posterUrlField.type = 'hidden';
        posterUrlField.id = 'moviePosterUrl';
        document.getElementById('movieForm').appendChild(posterUrlField);
    }
    posterUrlField.value = movie.posterUrl || '';

    // Показываем превью постера если есть
    const posterPreview = document.getElementById('posterPreview');
    if (movie.posterUrl) {
        // Используем функцию нормализации для правильного отображения
        const posterUrl = normalizeImageUrl(movie.posterUrl, '/image/films/default-poster.jpg');
        posterPreview.innerHTML = `<img src="${posterUrl}" alt="Предпросмотр постера" style="max-width: 200px; max-height: 300px; border-radius: 8px;">`;
    } else {
        posterPreview.innerHTML = '';
    }

    // Заполняем режиссёра
    const directorName = movie.director ? movie.director.fullName : '';
    document.getElementById('movieDirector').value = directorName;

    // Заполняем жанры
    let genresValue = '';
    if (movie.genres && Array.isArray(movie.genres)) {
        const genresArray = Array.from(movie.genres);
        genresValue = genresArray.map(g => g.name).join(', ');
    }
    document.getElementById('movieGenres').value = genresValue;

    // Заполняем актёров
    let actorsValue = '';
    if (movie.actors && Array.isArray(movie.actors)) {
        const actorsArray = Array.from(movie.actors);
        actorsValue = actorsArray.map(a => a.fullName).join(', ');
    }
    document.getElementById('movieActors').value = actorsValue;

    // Добавляем скрытое поле для ID редактируемого фильма
    let movieIdField = document.getElementById('editMovieId');
    if (!movieIdField) {
        movieIdField = document.createElement('input');
        movieIdField.type = 'hidden';
        movieIdField.id = 'editMovieId';
        document.getElementById('movieForm').appendChild(movieIdField);
    }
    movieIdField.value = movieId;

    // Меняем заголовок модального окна
    const modalTitle = document.querySelector('#addMovieModal .modal-header h3');
    if (modalTitle) {
        modalTitle.textContent = 'Редактировать фильм';
    }

    // Меняем кнопку
    const submitButton = document.querySelector('#addMovieModal .modal-footer .action-button.primary');
    if (submitButton) {
        submitButton.textContent = 'Сохранить изменения';
        submitButton.onclick = saveMovieChanges;
    }

    showModal('addMovieModal');
}

// Функция сохранения изменений фильма
async function saveMovieChanges() {
    const movieIdField = document.getElementById('editMovieId');
    if (!movieIdField || !movieIdField.value) {
        addNewMovie();
        return;
    }

    const movieId = movieIdField.value;
    const fileInput = document.getElementById('moviePosterFile');
    const directorName = document.getElementById('movieDirector').value.trim();
    const genresInput = document.getElementById('movieGenres').value.trim();
    const actorsInput = document.getElementById('movieActors').value.trim();
    const countriesInput = document.getElementById('movieCountries').value.trim();

    const movieData = {
        title: document.getElementById('movieTitle').value.trim(),
        description: document.getElementById('movieDescription').value.trim(),
        releaseYear: document.getElementById('movieYear').value ? parseInt(document.getElementById('movieYear').value) : null,
        duration: document.getElementById('movieDuration').value ? parseInt(document.getElementById('movieDuration').value) : null,
        country: countriesInput,
        directorName: directorName || null,
        genreNames: genresInput ? genresInput.split(',').map(g => g.trim()).filter(g => g) : [],
        actorNames: actorsInput ? actorsInput.split(',').map(a => a.trim()).filter(a => a) : []
    };

    if (!movieData.title) {
        showNotification('Введите название фильма', 'error');
        return;
    }

    try {
        // Если выбран новый файл, загружаем его
        if (fileInput && fileInput.files[0]) {
            const uploadResult = await uploadFile(fileInput.files[0], 'poster');
            movieData.posterUrl = uploadResult.fileName; // Сохраняем только имя файла
        } else {
            // Сохраняем существующий постер (не меняем)
            movieData.posterUrl = document.getElementById('moviePosterUrl').value;
        }

        const response = await fetch(`${apiBase}/movies/${movieId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(movieData)
        });

        if (response.ok) {
            showNotification('Фильм успешно обновлен', 'success');
            closeModal('addMovieModal');
            resetMovieModal();
            await loadMovies();
        } else {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { message: errorText || 'Неизвестная ошибка' };
            }
            throw new Error(errorData.message || `Ошибка HTTP: ${response.status}`);
        }
    } catch (error) {
        console.error('Ошибка обновления фильма:', error);
        showNotification(`Не удалось обновить фильм: ${error.message}`, 'error');
    }
}

// Функция сброса модального окна фильма
function resetMovieModal() {
    // Удаляем скрытые поля
    const movieIdField = document.getElementById('editMovieId');
    if (movieIdField) {
        movieIdField.remove();
    }

    const posterUrlField = document.getElementById('moviePosterUrl');
    if (posterUrlField) {
        posterUrlField.remove();
    }

    // Возвращаем заголовок
    const modalTitle = document.querySelector('#addMovieModal .modal-header h3');
    if (modalTitle) {
        modalTitle.textContent = 'Добавить фильм';
    }

    // Возвращаем кнопку
    const submitButton = document.querySelector('#addMovieModal .modal-footer .action-button.primary');
    if (submitButton) {
        submitButton.textContent = 'Добавить';
        submitButton.onclick = addNewMovie;
    }

    // Очищаем форму и превью
    const form = document.getElementById('movieForm');
    if (form) {
        form.reset();
    }
    document.getElementById('posterPreview').innerHTML = '';
}

// Функция удаления фильма
async function deleteMovie(movieId) {
    if (!confirm('Вы уверены, что хотите удалить этот фильм?')) {
        return;
    }

    try {
        const response = await fetch(`${apiBase}/movies/${movieId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        if (response.ok) {
            showNotification('Фильм удален', 'success');
            await loadMovies();
        } else {
            const errorText = await response.text();
            throw new Error(errorText || 'Ошибка удаления фильма');
        }
    } catch (error) {
        console.error('Ошибка удаления фильма:', error);
        showNotification(`Не удалось удалить фильм: ${error.message}`, 'error');
    }
}

// Выход из системы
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

// Утилиты
function formatDate(dateString) {
    if (!dateString) return 'Не указана';
    try {
        return new Date(dateString).toLocaleDateString('ru-RU');
    } catch (error) {
        return 'Неверная дата';
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="notification-close">&times;</button>
    `;

    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        color: #f8fafc;
        font-weight: 500;
        z-index: 1001;
        display: flex;
        align-items: center;
        gap: 1rem;
        max-width: 400px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        animation: slideIn 0.3s ease;
    `;

    if (type === 'error') {
        notification.style.background = 'rgba(239, 68, 68, 0.9)';
        notification.style.border = '1px solid rgba(239, 68, 68, 0.5)';
    } else if (type === 'success') {
        notification.style.background = 'rgba(34, 197, 94, 0.9)';
        notification.style.border = '1px solid rgba(34, 197, 94, 0.5)';
    } else {
        notification.style.background = 'rgba(99, 102, 241, 0.9)';
        notification.style.border = '1px solid rgba(99, 102, 241, 0.5)';
    }

    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.style.cssText = `
        background: transparent;
        border: none;
        color: inherit;
        font-size: 1.2rem;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: background 0.2s ease;
    `;

    closeBtn.addEventListener('click', () => {
        notification.remove();
    });

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Добавляем CSS для анимации уведомлений
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .notification-close:hover {
        background: rgba(255, 255, 255, 0.2) !important;
    }
`;
document.head.appendChild(style);