package pl.team.memora.dto.live;

public record RoomCreatedResponse(
        String code,
        String hostToken,
        LobbyResponse lobby
) {}
