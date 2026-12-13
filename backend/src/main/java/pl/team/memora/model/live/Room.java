package pl.team.memora.model.live;

import lombok.Getter;
import lombok.Setter;
import pl.team.memora.service.LiveQuizService;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Getter
@Setter
public class Room {
    private final String code;
    private final String setName;
    private final String hostNickname;
    private final String hostToken;

    private final List<LiveQuestion>  questions;
    private final Map<String, Player> players = new LinkedHashMap<>();

    private String status = "LOBBY";
    private int    currentQuestionIndex;

    public Room(String code, String setName, String hostNickname, String hostToken, List<LiveQuestion> questions) {
        this.code         = code;
        this.setName      = setName;
        this.hostNickname = hostNickname;
        this.hostToken    = hostToken;
        this.questions    = questions;
    }
}