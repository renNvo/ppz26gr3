package pl.team.memora.service;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import pl.team.memora.dto.StudyFlashcardResponse;
import pl.team.memora.dto.StudyResponse;
import pl.team.memora.model.Flashcard;
import pl.team.memora.model.FlashcardSet;
import pl.team.memora.model.User;
import pl.team.memora.repository.FlashcardRepository;
import pl.team.memora.repository.FlashcardSetRepository;
import pl.team.memora.repository.UserRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StudyService {

    private final FlashcardRepository flashcardRepository;
    private final FlashcardSetRepository setRepository;
    private final UserRepository userRepository;

    private User getCurrentUser() {

        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        return userRepository.findByName(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    private FlashcardSet getUserSet(Long setId, Long userId) {

        return setRepository.findByIdAndUser_Id(setId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Flashcard set not found"
                ));
    }

    private List<Flashcard> getFlashcards(Long setId, Long userId) {

        return flashcardRepository
                .findAllByFlashcardSet_IdAndFlashcardSet_User_IdOrderByIdAsc(
                        setId,
                        userId
                );
    }

    private StudyFlashcardResponse toResponse(
            Flashcard flashcard,
            int index,
            int total
    ) {

        return new StudyFlashcardResponse(
                flashcard.getId(),
                flashcard.getFront(),
                flashcard.getBack(),
                index + 1,
                total
        );
    }

    @Transactional(readOnly = true)
    public StudyResponse startStudy(Long setId) {

        User user = getCurrentUser();

        FlashcardSet set = getUserSet(setId, user.getId());

        List<Flashcard> flashcards = getFlashcards(
                setId,
                user.getId()
        );

        int total = flashcards.size();

        List<StudyFlashcardResponse> responses =
                java.util.stream.IntStream.range(0, total)
                        .mapToObj(index -> toResponse(
                                flashcards.get(index),
                                index,
                                total
                        ))
                        .toList();

        return new StudyResponse(
                set.getId(),
                set.getName(),
                total,
                responses
        );
    }

    @Transactional(readOnly = true)
    public StudyFlashcardResponse getFlashcard(
            Long setId,
            int index
    ) {

        User user = getCurrentUser();

        getUserSet(setId, user.getId());

        List<Flashcard> flashcards = getFlashcards(
                setId,
                user.getId()
        );

        if (index < 0 || index >= flashcards.size()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Flashcard not found at index: " + index
            );
        }

        return toResponse(
                flashcards.get(index),
                index,
                flashcards.size()
        );
    }
}