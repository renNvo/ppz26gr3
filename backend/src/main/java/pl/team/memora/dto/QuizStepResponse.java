package pl.team.memora.dto;

public record QuizStepResponse(
        Long quizId,
        boolean finished,
        QuizQuestionResponse question,
        QuizResultResponse result
) {}