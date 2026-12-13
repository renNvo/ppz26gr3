package pl.team.memora.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.web.bind.annotation.*;
import pl.team.memora.dto.live.*;
import pl.team.memora.service.LiveQuizService;

@RestController
@RequestMapping("/api/live/rooms")
@RequiredArgsConstructor
public class LiveRoomController {

    private final LiveQuizService liveQuizService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RoomCreatedResponse createRoom(@RequestBody CreateRoomRequest request) {
        return liveQuizService.createRoom(request.setId());
    }

    @PostMapping("/{code}/join")
    public JoinRoomResponse joinRoom(@PathVariable String code, @RequestBody JoinRoomRequest request) {
        return liveQuizService.joinRoom(code, request.nickname());
    }

    @PostMapping("/{code}/start")
    public LobbyResponse startRoom(@PathVariable String code, @RequestBody StartRoomRequest request) {
        return liveQuizService.startRoom(code, request.hostToken());
    }

    @MessageMapping("/live/{code}/answer")
    public void submitAnswer(@DestinationVariable String code, @Payload AnswerRequest request) {
        liveQuizService.submitAnswer(code, request);
    }
}
