package pl.team.memora.dto;

import java.util.List;

public record QuizQuestionResponse(
        int questionNumber,
        int totalQuestions,
        String question,
        List<QuizOptionResponse> options
) {}