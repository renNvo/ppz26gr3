package pl.team.memora.dto.live;

public record ProgressResponse(
        int questionNumber,
        int totalQuestions,
        int answeredPlayers,
        int totalPlayers
) {}
