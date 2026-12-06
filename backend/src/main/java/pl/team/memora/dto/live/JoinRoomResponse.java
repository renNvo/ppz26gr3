package pl.team.memora.dto.live;

public record JoinRoomResponse(
        String playerToken,
        LobbyResponse lobby
) {}
