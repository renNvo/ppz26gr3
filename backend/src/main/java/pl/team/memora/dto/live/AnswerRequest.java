package pl.team.memora.dto.live;

public record AnswerRequest(
        String playerToken,
        int questionNumber,
        Long optionId
) {}
