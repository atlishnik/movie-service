package com.server.movie_service.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageController {

    @GetMapping("/")
    public String home() {
        return "forward:/html/index.html";
    }

    @GetMapping("/index")
    public String index() {
        return "forward:/html/index.html";
    }

    @GetMapping("/login")
    public String login() {
        return "forward:/html/login.html";
    }

    @GetMapping("/register")
    public String register() {
        return "forward:/html/register.html";
    }

    @GetMapping("/movies")
    public String movies() {
        return "forward:/html/movies.html";
    }

    @GetMapping("/movie")
    public String movie() {
        return "forward:/html/movie.html";
    }

    @GetMapping("/profile")
    public String profile() {
        return "forward:/html/profile.html";
    }

    @GetMapping("/movie/{id}")
    public String movieDetail() {
        return "forward:/html/movie-detail.html";
    }

    @GetMapping("/search")
    public String search() {
        return "forward:/html/search.html";
    }

    @GetMapping("/admin")
    public String admin() {
        return "forward:/html/admin.html";
    }

    @GetMapping("/actors")
    public String actors() {
        return "forward:/html/actors.html";
    }

    @GetMapping("/actor")
    public String actor() {
        return "forward:/html/actor.html";
    }

    // Добавим в PageController.java
    @GetMapping("/catalog")
    public String catalog() {
        return "forward:/html/catalog.html";
    }

    // Fallback для всех остальных маршрутов - возвращаем index.html
    // для поддержки client-side routing в SPA
    @GetMapping("/{path:[^\\.]*}")
    public String redirect() {
        return "forward:/html/index.html";
    }
}