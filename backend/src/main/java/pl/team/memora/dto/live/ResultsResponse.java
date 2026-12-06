package pl.team.memora.dto.live;

import java.util.List;

public record ResultsResponse(
        String code,
        int totalQuestions,
        List<PlayerResult> ranking
) {}
