package pl.team.memora.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "quiz_attempts")
@Getter
@Setter
@NoArgsConstructor
public class QuizAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "flashcard_set_id", nullable = false)
    private FlashcardSet flashcardSet;

    @Lob
    @Column(nullable = false)
    private String questionsJson;

    @Lob
    @Column(nullable = false)
    private String answersJson;

    @Column(nullable = false)
    private int currentQuestionIndex;

    @Column(nullable = false)
    private boolean completed;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private String setNameSnapshot;

    private Instant completedAt;

    private int totalQuestions;

    private int correctAnswers;

    private int scorePercent;

    public QuizAttempt(User user, FlashcardSet flashcardSet,
                       String questionsJson, String answersJson,
                       String setNameSnapshot, int totalQuestions) {
        this.user = user;
        this.flashcardSet = flashcardSet;
        this.questionsJson = questionsJson;
        this.answersJson = answersJson;
        this.setNameSnapshot = setNameSnapshot;
        this.totalQuestions = totalQuestions;
        this.currentQuestionIndex = 0;
        this.completed = false;
        this.createdAt = Instant.now();
    }
}