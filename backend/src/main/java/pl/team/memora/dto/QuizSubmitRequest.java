package pl.team.memora.dto;

import java.util.List;

public record QuizSubmitRequest(
        List<QuizAnswerRequest> answers
) {}