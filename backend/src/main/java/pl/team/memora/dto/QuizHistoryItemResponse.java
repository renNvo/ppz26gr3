package pl.team.memora.dto;

import java.time.Instant;

public record QuizHistoryItemResponse(
        Long quizId,
        String setName,
        Instant completedAt,
        int pointsEarned,
        int maxPoints,
        int scorePercent
) {}