package pl.team.memora.repository;

import pl.team.memora.model.FlashcardSet;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FlashcardSetRepository extends JpaRepository<FlashcardSet, Long> {

    List<FlashcardSet> findAllByUser_Id(Long userId);

    Optional<FlashcardSet> findByIdAndUser_Id(Long id, Long userId);
}