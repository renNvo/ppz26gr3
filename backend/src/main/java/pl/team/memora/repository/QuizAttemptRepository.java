package pl.team.memora.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.team.memora.model.QuizAttempt;

import java.util.List;
import java.util.Optional;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {

    Optional<QuizAttempt> findByIdAndUser_Id(Long id, Long userId);

    List<QuizAttempt> findAllByUser_IdAndCompletedTrueOrderByCompletedAtDesc(Long userId);
}