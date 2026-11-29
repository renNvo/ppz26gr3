package pl.team.memora.repository;

import pl.team.memora.model.Flashcard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FlashcardRepository extends JpaRepository<Flashcard, Long> {

    List<Flashcard> findAllByFlashcardSet_IdAndFlashcardSet_User_IdOrderByIdAsc(Long setId, Long userId);

    Optional<Flashcard> findByIdAndFlashcardSet_IdAndFlashcardSet_User_Id(Long id, Long setId, Long userId);
}