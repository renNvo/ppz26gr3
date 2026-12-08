package pl.team.memora.dto;

import java.util.List;

public record QuizStartResponse(
        Long setId,
        String setName,
        int totalQuestions,
        List<QuizQuestionResponse> questions
) {}