package pl.team.memora.dto;

import java.util.List;

public record QuizResultResponse(
        Long setId,
        String setName,
        int totalQuestions,
        int correctAnswers,
        int incorrectAnswers,
        int pointsEarned,
        int maxPoints,
        int scorePercent,
        List<QuizQuestionResult> results
) {}