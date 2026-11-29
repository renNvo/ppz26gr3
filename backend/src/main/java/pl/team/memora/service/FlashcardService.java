
package pl.team.memora.service;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import pl.team.memora.dto.FlashcardRequest;
import pl.team.memora.dto.FlashcardResponse;
import pl.team.memora.model.Flashcard;
import pl.team.memora.model.FlashcardSet;
import pl.team.memora.model.User;
import pl.team.memora.repository.FlashcardRepository;
import pl.team.memora.repository.FlashcardSetRepository;
import pl.team.memora.repository.UserRepository;

import java.util.List;

@Service
public class FlashcardService {

    private final FlashcardRepository flashcardRepository;
    private final FlashcardSetRepository setRepository;
    private final UserRepository userRepository;

    public FlashcardService(FlashcardRepository flashcardRepository, FlashcardSetRepository setRepository, UserRepository userRepository) {
        this.flashcardRepository = flashcardRepository;
        this.setRepository = setRepository;
        this.userRepository = userRepository;
    }

    private User getCurrentUser() {

        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        return userRepository.findByName(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private FlashcardSet getUserSet(Long setId, Long userId) {

        return setRepository.findByIdAndUser_Id(setId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Flashcard set not found"
                ));
    }

    private Flashcard getUserFlashcard(Long flashcardId, Long setId, Long userId) {
        return flashcardRepository
                .findByIdAndFlashcardSet_IdAndFlashcardSet_User_Id(flashcardId, setId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Flashcard not found"
                ));
    }

    private FlashcardResponse toResponse(Flashcard flashcard) {
        return new FlashcardResponse(
                flashcard.getId(),
                flashcard.getFront(),
                flashcard.getBack(),
                flashcard.getFlashcardSet().getId()
        );
    }

    @Transactional
    public FlashcardResponse create(Long setId, FlashcardRequest request) {

        User user = getCurrentUser();
        FlashcardSet set = getUserSet(setId, user.getId());

        Flashcard flashcard = new Flashcard();

        flashcard.setFront(request.front().trim());
        flashcard.setBack(request.back().trim());
        flashcard.setFlashcardSet(set);

        return toResponse(flashcardRepository.save(flashcard));
    }

    @Transactional(readOnly = true)
    public List<FlashcardResponse> getAll(Long setId) {

        User user = getCurrentUser();

        getUserSet(setId, user.getId());

        return flashcardRepository
                .findAllByFlashcardSet_IdAndFlashcardSet_User_IdOrderByIdAsc(
                        setId,
                        user.getId()
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public FlashcardResponse getById(Long setId, Long flashcardId) {
        User user = getCurrentUser();
        return toResponse(
                getUserFlashcard(flashcardId, setId, user.getId())
        );
    }

    @Transactional
    public FlashcardResponse update(Long setId, Long flashcardId, FlashcardRequest request) {
        User user = getCurrentUser();

        Flashcard flashcard = getUserFlashcard(flashcardId, setId, user.getId());

        flashcard.setFront(request.front().trim());
        flashcard.setBack(request.back().trim());

        return toResponse(flashcard);
    }

    @Transactional
    public void delete(Long setId, Long flashcardId) {

        User user = getCurrentUser();

        Flashcard flashcard = getUserFlashcard(flashcardId, setId, user.getId());

        flashcardRepository.delete(flashcard);
    }
}