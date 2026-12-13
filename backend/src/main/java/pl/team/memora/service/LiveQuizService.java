package pl.team.memora.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import pl.team.memora.dto.live.*;
import pl.team.memora.model.Flashcard;
import pl.team.memora.model.FlashcardSet;
import pl.team.memora.model.User;
import pl.team.memora.model.live.LiveQuestion;
import pl.team.memora.model.live.Option;
import pl.team.memora.model.live.Player;
import pl.team.memora.model.live.Room;
import pl.team.memora.repository.FlashcardRepository;
import pl.team.memora.repository.FlashcardSetRepository;
import pl.team.memora.repository.UserRepository;

import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class LiveQuizService {

    private static final String CODE_CHARS  = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int    CODE_LENGTH = 8;

    private final FlashcardRepository    flashcardRepository;
    private final FlashcardSetRepository setRepository;
    private final UserRepository         userRepository;
    private final SimpMessagingTemplate  messaging;

    private final Map<String, Room> rooms  = new ConcurrentHashMap<>();
    private final SecureRandom      random = new SecureRandom();

    public RoomCreatedResponse createRoom(Long setId) {
        User host = getCurrentUser();

        FlashcardSet set = setRepository.findByIdAndUser_Id(setId, host.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Zestaw fiszek nie został znaleziony"
                ));

        List<Flashcard> cards =
                flashcardRepository
                        .findAllByFlashcardSet_IdAndFlashcardSet_User_IdOrderByIdAsc(
                                setId, host.getId()
                        );

        if (cards.size() < 4) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quiz na żywo wymaga co najmniej 4 fiszek"
            );
        }

        List<LiveQuestion> questions = createQuestions(cards);
        String             code      = generateUniqueCode();
        String             hostToken = UUID.randomUUID().toString();

        Room room = new Room(
                code,
                set.getName(),
                host.getName(),
                hostToken,
                questions
        );

        rooms.put(code, room);

        return new RoomCreatedResponse(code, hostToken, toLobby(room));
    }

    public JoinRoomResponse joinRoom(String rawCode, String nickname) {
        String code = normalizeCode(rawCode);

        if (nickname == null || nickname.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Pseudonim jest wymagany"
            );
        }

        Room room = getRoom(code);

        synchronized (room) {
            if (!"LOBBY".equals(room.getStatus())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Quiz już się rozpoczął"
                );
            }

            String normalizedNickname = nickname.trim();

            boolean nicknameTaken = room.getPlayers().values().stream()
                    .anyMatch(player ->
                            player.getNickname().equalsIgnoreCase(normalizedNickname));

            if (nicknameTaken) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Pseudonim jest już w użyciu"
                );
            }

            String playerToken = UUID.randomUUID().toString();
            room.getPlayers().put(playerToken, new Player(normalizedNickname));

            LobbyResponse lobby = toLobby(room);
            messaging.convertAndSend("/topic/live/" + code + "/lobby", lobby);

            return new JoinRoomResponse(playerToken, lobby);
        }
    }

    public LobbyResponse startRoom(String rawCode, String hostToken) {
        String code = normalizeCode(rawCode);
        Room   room = getRoom(code);

        synchronized (room) {
            if (!room.getHostToken().equals(hostToken)) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Tylko gospodarz może rozpocząć quiz"
                );
            }

            if (!"LOBBY".equals(room.getStatus())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Quiz już się rozpoczął"
                );
            }

            if (room.getPlayers().isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Przynajmniej jeden gracz musi dołączyć"
                );
            }

            room.setStatus("ACTIVE");

            LobbyResponse lobby = toLobby(room);
            messaging.convertAndSend("/topic/live/" + code + "/lobby", lobby);
            publishCurrentQuestion(room);

            return lobby;
        }
    }

    public void submitAnswer(String rawCode, AnswerRequest request) {
        String code = normalizeCode(rawCode);
        Room   room = getRoom(code);

        if (request == null || request.playerToken() == null
                || request.optionId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Odpowiedź jest wymagana"
            );
        }

        synchronized (room) {
            if (!"ACTIVE".equals(room.getStatus())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Quiz nie jest aktywny"
                );
            }

            Player player = room.getPlayers().get(request.playerToken());
            if (player == null) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Gracz nie znajduje się w tym pokoju"
                );
            }

            int          questionIndex = room.getCurrentQuestionIndex();
            LiveQuestion question      = room.getQuestions().get(questionIndex);

            if (request.questionNumber() != questionIndex + 1) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "To nie jest aktualne pytanie"
                );
            }

            if (player.getAnsweredQuestionNumber() == questionIndex + 1) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Już odpowiedziałeś na to pytanie"
                );
            }

            boolean optionBelongsToQuestion = question.options().stream()
                    .anyMatch(option -> option.id().equals(request.optionId()));

            if (!optionBelongsToQuestion) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Wybrana opcja nie należy do tego pytania"
                );
            }

            if (question.correctOptionId().equals(request.optionId())) {
                player.setPoints(player.getPoints() + 1);
            }

            player.setAnsweredQuestionNumber(questionIndex + 1);

            int answeredPlayers = (int) room.getPlayers().values().stream()
                    .filter(p -> p.getAnsweredQuestionNumber() == questionIndex + 1)
                    .count();

            ProgressResponse progress = new ProgressResponse(
                    questionIndex + 1,
                    room.getQuestions().size(),
                    answeredPlayers,
                    room.getPlayers().size()
            );

            messaging.convertAndSend(
                    "/topic/live/" + code + "/progress",
                    progress
            );

            if (answeredPlayers == room.getPlayers().size()) {
                advance(room);
            }
        }
    }

    private void advance(Room room) {
        room.setCurrentQuestionIndex(room.getCurrentQuestionIndex() + 1);

        if (room.getCurrentQuestionIndex() >= room.getQuestions().size()) {
            room.setStatus("FINISHED");

            ResultsResponse results = createRanking(room);
            messaging.convertAndSend(
                    "/topic/live/" + room.getCode() + "/results",
                    results
            );
            messaging.convertAndSend(
                    "/topic/live/" + room.getCode() + "/lobby",
                    toLobby(room)
            );
            return;
        }

        publishCurrentQuestion(room);
    }

    private void publishCurrentQuestion(Room room) {
        LiveQuestion question = room.getQuestions().get(room.getCurrentQuestionIndex());

        QuestionResponse response = new QuestionResponse(
                room.getCurrentQuestionIndex() + 1,
                room.getQuestions().size(),
                question.front(),
                question.options().stream()
                        .map(option -> new OptionResponse(option.id(), option.text()))
                        .toList()
        );

        messaging.convertAndSend(
                "/topic/live/" + room.getCode() + "/question",
                response
        );
    }

    private ResultsResponse createRanking(Room room) {
        List<PlayerResult> ranking = room.getPlayers().values().stream()
                .sorted(Comparator.comparingInt(Player::getPoints).reversed()
                        .thenComparing(p -> p.getNickname().toLowerCase(Locale.ROOT)))
                .map(new java.util.function.Function<Player, PlayerResult>() {
                    private int rank = 0;

                    @Override
                    public PlayerResult apply(Player player) {
                        rank++;
                        return new PlayerResult(rank, player.getNickname(), player.getPoints());
                    }
                })
                .toList();

        return new ResultsResponse(
                room.getCode(),
                room.getQuestions().size(),
                ranking
        );
    }

    private List<LiveQuestion> createQuestions(List<Flashcard> cards) {
        List<Flashcard> shuffledQuestions = new ArrayList<>(cards);
        Collections.shuffle(shuffledQuestions);

        List<LiveQuestion> questions = new ArrayList<>();

        for (Flashcard questionCard : shuffledQuestions) {
            List<Flashcard> distractors = new ArrayList<>(cards.stream()
                    .filter(card -> !card.getId().equals(questionCard.getId()))
                    .toList());

            Collections.shuffle(distractors);

            List<Option> options = new ArrayList<>();
            options.add(new Option(questionCard.getId(), questionCard.getBack()));

            for (Flashcard distractor : distractors.subList(0, 3)) {
                options.add(new Option(distractor.getId(), distractor.getBack()));
            }

            Collections.shuffle(options);

            questions.add(new LiveQuestion(
                    questionCard.getFront(),
                    questionCard.getId(),
                    options
            ));
        }

        return questions;
    }

    private LobbyResponse toLobby(Room room) {
        return new LobbyResponse(
                room.getCode(),
                room.getSetName(),
                room.getStatus(),
                room.getHostNickname(),
                room.getPlayers().values().stream().map(Player::getNickname).toList()
        );
    }

    private String generateUniqueCode() {
        String code;

        do {
            StringBuilder builder = new StringBuilder(CODE_LENGTH);
            for (int i = 0; i < CODE_LENGTH; i++) {
                builder.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            }
            code = builder.toString();
        } while (rooms.containsKey(code));

        return code;
    }

    private String normalizeCode(String code) {
        if (code == null || code.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Kod pokoju jest wymagany"
            );
        }
        return code.trim().toUpperCase(Locale.ROOT);
    }

    private Room getRoom(String code) {
        Room room = rooms.get(code);
        if (room == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Pokój na żywo nie został znaleziony"
            );
        }
        return room;
    }

    private User getCurrentUser() {
        String username = SecurityContextHolder.getContext()
                .getAuthentication()
                .getName();

        return userRepository.findByName(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Użytkownik nie został znaleziony"
                ));
    }
}