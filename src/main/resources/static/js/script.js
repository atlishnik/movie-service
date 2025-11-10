const apiBase = "http://localhost:8080/api";

// Загрузка фильмов
async function loadMovies() {
    const response = await fetch(`${apiBase}/movies`);
    const movies = await response.json();

    const container = document.getElementById("movies");
    container.innerHTML = "";

    movies.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card";
        card.innerHTML = `
      <img src="${movie.posterUrl || 'https://via.placeholder.com/200'}" width="200">
      <h3>${movie.title}</h3>
      <p>${movie.year} • ${movie.country}</p>
      <p>${movie.genre?.name || 'Жанр неизвестен'}</p>
    `;
        container.appendChild(card);
    });
}

// Поиск фильмов
document.getElementById("search")?.addEventListener("input", async (e) => {
    const query = e.target.value.toLowerCase();
    const response = await fetch(`${apiBase}/movies`);
    const movies = await response.json();
    const filtered = movies.filter(m => m.title.toLowerCase().includes(query));
    const container = document.getElementById("movies");
    container.innerHTML = "";
    filtered.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card";
        card.innerHTML = `<h3>${movie.title}</h3><p>${movie.year}</p>`;
        container.appendChild(card);
    });
});

loadMovies();
