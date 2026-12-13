package pl.team.memora.dto.live;

import java.util.List;

public record QuestionResponse(
        int questionNumber,
        int totalQuestions,
        String question,
        List<OptionResponse> options
) {}
