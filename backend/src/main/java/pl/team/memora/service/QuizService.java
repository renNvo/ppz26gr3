package pl.team.memora.service;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.core.type.TypeReference;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.team.memora.dto.*;
import pl.team.memora.model.Flashcard;
import pl.team.memora.model.FlashcardSet;
import pl.team.memora.model.QuizAttempt;
import pl.team.memora.model.User;
import pl.team.memora.repository.FlashcardRepository;
import pl.team.memora.repository.FlashcardSetRepository;
import pl.team.memora.repository.QuizAttemptRepository;
import pl.team.memora.repository.UserRepository;

import java.util.*;

@Service
@RequiredArgsConstructor
public class QuizService {

    private final FlashcardRepository flashcardRepository;
    private final FlashcardSetRepository setRepository;
    private final QuizAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    private User getCurrentUser() {
        String username = SecurityContextHolder.getContext()
                .getAuthentication()
                .getName();

        return userRepository.findByName(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));
    }

    @Transactional
    public QuizStepResponse startQuiz(Long setId) {
        User user = getCurrentUser();

        FlashcardSet set = setRepository.findByIdAndUser_Id(setId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Flashcard set not found"
                ));

        List<Flashcard> cards =
                flashcardRepository
                        .findAllByFlashcardSet_IdAndFlashcardSet_User_IdOrderByIdAsc(
                                setId, user.getId()
                        );

        if (cards.size() < 4) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quiz requires at least 4 flashcards"
            );
        }

        List<StoredQuestion> questions = createQuestions(cards);

        QuizAttempt attempt = new QuizAttempt(
                user,
                set,
                writeJson(questions),
                writeJson(new ArrayList<StoredAnswer>()),
                set.getName(),
                questions.size()
        );

        attempt = attemptRepository.save(attempt);

        return new QuizStepResponse(
                attempt.getId(),
                false,
                toResponse(questions.get(0), 0, questions.size()),
                null
        );
    }

    @Transactional
    public QuizStepResponse answer(Long quizId, QuizAnswerRequest request) {
        if (request == null || request.optionId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "An answer is required"
            );
        }

        User user = getCurrentUser();

        QuizAttempt attempt = attemptRepository
                .findByIdAndUser_Id(quizId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Quiz not found"
                ));

        if (attempt.isCompleted()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Quiz is already completed"
            );
        }

        List<StoredQuestion> questions = readQuestions(attempt);
        List<StoredAnswer> answers = readAnswers(attempt);
        int currentIndex = attempt.getCurrentQuestionIndex();

        if (request.questionNumber() != currentIndex + 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Answer the current question before continuing"
            );
        }

        StoredQuestion question = questions.get(currentIndex);

        StoredOption selectedOption = question.options().stream()
                .filter(option -> option.id().equals(request.optionId()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Selected option does not belong to this question"
                ));

        answers.add(new StoredAnswer(selectedOption.id(), selectedOption.text()));
        attempt.setAnswersJson(writeJson(answers));
        attempt.setCurrentQuestionIndex(currentIndex + 1);

        if (attempt.getCurrentQuestionIndex() == questions.size()) {
            attempt.setCompleted(true);

            QuizResultResponse result = createResult(
                    attempt,
                    questions,
                    answers
            );

            attempt.setCompletedAt(java.time.Instant.now());
            attempt.setCorrectAnswers(result.correctAnswers());
            attempt.setScorePercent(result.scorePercent());

            attemptRepository.save(attempt);

            return new QuizStepResponse(
                    attempt.getId(), true, null, result
            );
        }

        attemptRepository.save(attempt);

        int nextIndex = attempt.getCurrentQuestionIndex();
        return new QuizStepResponse(
                attempt.getId(),
                false,
                toResponse(questions.get(nextIndex), nextIndex, questions.size()),
                null
        );
    }

    private List<StoredQuestion> createQuestions(List<Flashcard> cards) {
        List<Flashcard> shuffledCards = new ArrayList<>(cards);
        Collections.shuffle(shuffledCards);

        List<StoredQuestion> questions = new ArrayList<>();

        for (Flashcard questionCard : shuffledCards) {
            List<Flashcard> distractors = new ArrayList<>(cards.stream()
                    .filter(card -> !card.getId().equals(questionCard.getId()))
                    .toList());

            Collections.shuffle(distractors);

            List<StoredOption> options = new ArrayList<>();
            options.add(new StoredOption(
                    questionCard.getId(), questionCard.getBack()
            ));

            for (Flashcard distractor : distractors.subList(0, 3)) {
                options.add(new StoredOption(
                        distractor.getId(), distractor.getBack()
                ));
            }

            Collections.shuffle(options);

            questions.add(new StoredQuestion(
                    questionCard.getFront(),
                    questionCard.getId(),
                    questionCard.getBack(),
                    options
            ));
        }

        return questions;
    }

    private QuizQuestionResponse toResponse(
            StoredQuestion question,
            int index,
            int total
    ) {
        List<QuizOptionResponse> options = question.options().stream()
                .map(option -> new QuizOptionResponse(
                        option.id(), option.text()
                ))
                .toList();

        return new QuizQuestionResponse(
                index + 1,
                total,
                question.front(),
                options
        );
    }

    private QuizResultResponse createResult(
            QuizAttempt attempt,
            List<StoredQuestion> questions,
            List<StoredAnswer> answers
    ) {
        List<QuizQuestionResult> results = new ArrayList<>();

        for (int i = 0; i < questions.size(); i++) {
            StoredQuestion question = questions.get(i);
            StoredAnswer answer = answers.get(i);
            boolean correct = answer.optionId().equals(question.correctOptionId());

            results.add(new QuizQuestionResult(
                    question.front(),
                    answer.text(),
                    question.correctAnswer(),
                    correct
            ));
        }

        int total = results.size();
        int correct = (int) results.stream()
                .filter(QuizQuestionResult::correct)
                .count();
        int incorrect = total - correct;
        int percent = total == 0
                ? 0
                : (int) Math.round(correct * 100.0 / total);

        return new QuizResultResponse(
                attempt.getFlashcardSet().getId(),
                attempt.getFlashcardSet().getName(),
                total,
                correct,
                incorrect,
                correct,
                total,
                percent,
                results
        );
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception exception) {
            throw new IllegalStateException("Could not save quiz data", exception);
        }
    }

    private List<StoredQuestion> readQuestions(QuizAttempt attempt) {
        try {
            return objectMapper.readValue(
                    attempt.getQuestionsJson(),
                    new TypeReference<>() {}
            );
        } catch (Exception exception) {
            throw new IllegalStateException("Could not read quiz questions", exception);
        }
    }

    private List<StoredAnswer> readAnswers(QuizAttempt attempt) {
        try {
            return objectMapper.readValue(
                    attempt.getAnswersJson(),
                    new TypeReference<>() {}
            );
        } catch (Exception exception) {
            throw new IllegalStateException("Could not read quiz answers", exception);
        }
    }

    // Publiczne rekordy, aby Jackson mógł zapisać i odczytać JSON próby.
    public record StoredOption(Long id, String text) {}
    public record StoredQuestion(
            String front,
            Long correctOptionId,
            String correctAnswer,
            List<StoredOption> options
    ) {}
    public record StoredAnswer(Long optionId, String text) {}

    @Transactional(readOnly = true)
    public List<QuizHistoryItemResponse> getHistory() {
        User user = getCurrentUser();

        return attemptRepository
                .findAllByUser_IdAndCompletedTrueOrderByCompletedAtDesc(user.getId())
                .stream()
                .map(attempt -> new QuizHistoryItemResponse(
                        attempt.getId(),
                        attempt.getSetNameSnapshot(),
                        attempt.getCompletedAt(),
                        attempt.getCorrectAnswers(),
                        attempt.getTotalQuestions(),
                        attempt.getScorePercent()
                ))
                .toList();
    }
}