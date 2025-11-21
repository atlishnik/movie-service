package com.server.movie_service.service.impl;

import com.server.movie_service.dto.ActorDTO;
import com.server.movie_service.entity.Actor;
import com.server.movie_service.repository.ActorRepository;
import com.server.movie_service.service.ActorService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RequiredArgsConstructor
@Service
public class ActorServiceImpl implements ActorService {

    private final ActorRepository actorRepository;

    @Override
    @Transactional(readOnly = true)
    public List<Actor> getAllActors() {
        return actorRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Actor> getActorById(Long id) {
        return actorRepository.findById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Actor> searchActorsByName(String name) {
        return actorRepository.findByFullNameContainingIgnoreCase(name);
    }

    @Override
    @Transactional
    public Actor saveActor(Actor actor) {
        return actorRepository.save(actor);
    }

    @Override
    @Transactional
    public void deleteActor(Long id) {
        actorRepository.deleteById(id);
    }

    @Override
    @Transactional
    public Actor saveActorFromDTO(ActorDTO actorDTO) {
        Actor actor = new Actor();
        return updateActorFromDTOInternal(actor, actorDTO);
    }

    @Override
    @Transactional
    public Actor updateActorFromDTO(Long id, ActorDTO actorDTO) {
        Actor actor = actorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Actor not found with id: " + id));
        return updateActorFromDTOInternal(actor, actorDTO);
    }

    // УПРОЩЕННЫЙ метод - только основные поля, без обработки фильмов
    private Actor updateActorFromDTOInternal(Actor actor, ActorDTO actorDTO) {
        // Обновляем только основные поля
        actor.setFullName(actorDTO.getFullName());

        if (actorDTO.getBirthDate() != null && !actorDTO.getBirthDate().isEmpty()) {
            try {
                actor.setBirthDate(LocalDate.parse(actorDTO.getBirthDate()));
            } catch (Exception e) {
                actor.setBirthDate(null);
            }
        } else {
            actor.setBirthDate(null);
        }

        actor.setCountry(actorDTO.getCountry());
        actor.setPhotoUrl(processActorPhotoUrl(actorDTO.getPhotoUrl()));

        // НЕ обрабатываем фильмы - они устанавливаются только через фильмы
        return actorRepository.save(actor);
    }

    // Вспомогательный метод для обработки URL фото
    private String processActorPhotoUrl(String photoUrl) {
        if (photoUrl == null || photoUrl.trim().isEmpty() ||
                "null".equals(photoUrl) || "undefined".equals(photoUrl)) {
            return "default-actor.jpg";
        } else if (photoUrl.startsWith("http://") || photoUrl.startsWith("https://")) {
            return photoUrl;
        } else if (photoUrl.startsWith("/image/")) {
            return photoUrl.substring(7);
        } else if (photoUrl.startsWith("/")) {
            return photoUrl.substring(1);
        }
        return photoUrl;
    }
}