package com.server.movie_service.repository;

import com.server.movie_service.entity.Actor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ActorRepository extends JpaRepository<Actor, Long> {
    List<Actor> findByFullNameContainingIgnoreCase(String name);
}