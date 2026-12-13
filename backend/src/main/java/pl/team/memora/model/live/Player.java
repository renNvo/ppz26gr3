package pl.team.memora.model.live;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class Player {

    private final String nickname;
    private       int    points;
    private       int    answeredQuestionNumber;

    public Player(String nickname) {
        this.nickname = nickname;
    }
}
