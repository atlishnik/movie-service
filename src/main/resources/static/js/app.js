// Главный файл приложения - точка входа

/**
 * Инициализация приложения после загрузки DOM
 */
document.addEventListener('DOMContentLoaded', async () => {
    // Создаем экземпляр приложения
    const app = new MovieService();

    // Загружаем данные
    await app.loadFeaturedMovie();
    await app.loadPopularMovies();
    await app.loadNewReleases();

    console.log('MovieService application initialized');
});

/**
 * Глобальные вспомогательные функции
 */

// Форматирование даты
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('ru-RU');
}

// Форматирование рейтинга
function formatRating(rating) {
    return rating ? rating.toFixed(1) : '0.0';
}

// Валидация email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Управление уведомлениями
const notification = {
    show(message, type = 'info') {
        // Здесь можно реализовать систему уведомлений
        console.log(`${type}: ${message}`);
    },

    error(message) {
        this.show(message, 'error');
    },

    success(message) {
        this.show(message, 'success');
    }
};