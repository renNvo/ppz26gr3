package pl.team.memora.model.live;

import java.util.List;

public record LiveQuestion(
        String front,
        Long correctOptionId,
        List<Option> options
) {
}
