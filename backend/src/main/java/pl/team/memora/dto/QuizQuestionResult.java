package pl.team.memora.dto;

public record QuizQuestionResult(
        String question,
        String selectedAnswer,
        String correctAnswer,
        boolean correct
) {}