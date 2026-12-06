package pl.team.memora.dto;

public record QuizAnswerRequest(
        int questionNumber,
        Long optionId
) {}