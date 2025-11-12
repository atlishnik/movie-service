// Файл для работы с API бэкенда

const API_BASE_URL = '/api';

/**
 * Утилита для выполнения API запросов
 */
async function apiCall(endpoint, options = {}) {
    const token = localStorage.getItem('authToken');
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}

/**
 * API для работы с фильмами
 */
const movieAPI = {
    // Получить все фильмы
    async getAllMovies() {
        return await apiCall('/movies');
    },

    // Получить фильм по ID
    async getMovieById(id) {
        return await apiCall(`/movies/${id}`);
    },

    // Поиск фильмов по названию
    async searchMovies(query) {
        return await apiCall(`/movies/search?title=${encodeURIComponent(query)}`);
    }
};

/**
 * API для работы с пользователями
 */
const userAPI = {
    // Получить текущего пользователя
    async getCurrentUser() {
        return await apiCall('/users/me');
    },

    // Получить пользователя по ID
    async getUserById(id) {
        return await apiCall(`/users/${id}`);
    }
};

/**
 * API для работы с отзывами
 */
const reviewAPI = {
    // Получить отзывы для фильма
    async getReviewsByMovie(movieId) {
        return await apiCall(`/reviews/movie/${movieId}`);
    },

    // Получить отзывы пользователя
    async getReviewsByUser(userId) {
        return await apiCall(`/reviews/user/${userId}`);
    },

    // Создать отзыв
    async createReview(reviewData) {
        return await apiCall('/reviews', {
            method: 'POST',
            body: JSON.stringify(reviewData)
        });
    }
};

/**
 * API для аутентификации
 */
const authAPI = {
    // Вход в систему
    async login(credentials) {
        const response = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });

        if (response.token) {
            localStorage.setItem('authToken', response.token);
        }

        return response;
    },

    // Регистрация
    async register(userData) {
        return await apiCall('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    // Выход из системы
    logout() {
        localStorage.removeItem('authToken');
        return apiCall('/auth/logout', {
            method: 'POST'
        });
    }
};