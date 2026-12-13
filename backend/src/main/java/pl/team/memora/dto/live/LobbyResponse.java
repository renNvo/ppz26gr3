package pl.team.memora.dto.live;

import java.util.List;

public record LobbyResponse(
        String code,
        String setName,
        String status,
        String hostNickname,
        List<String> players
) {}
