package com.server.movie_service.service;

import com.server.movie_service.entity.Actor;
import java.util.List;
import java.util.Optional;

public interface ActorService {
    List<Actor> getAllActors();
    Optional<Actor> getActorById(Long id);
    List<Actor> searchActorsByName(String name);
    Actor saveActor(Actor actor);
    void deleteActor(Long id);
}
