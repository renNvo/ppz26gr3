package pl.team.memora.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import pl.team.memora.dto.FlashcardSetRequest;
import pl.team.memora.dto.FlashcardSetResponse;
import pl.team.memora.model.FlashcardSet;
import pl.team.memora.model.User;
import pl.team.memora.repository.FlashcardSetRepository;
import pl.team.memora.repository.UserRepository;

import java.util.List;

@Service
public class FlashcardSetService {

    private final FlashcardSetRepository setRepository;
    private final UserRepository userRepository;

    public FlashcardSetService(FlashcardSetRepository setRepository, UserRepository userRepository) {
        this.setRepository = setRepository;
        this.userRepository = userRepository;
    }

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

    private FlashcardSet getUserSet(Long id, Long userId) {
        return setRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Flashcard set not found"
                ));
    }

    private FlashcardSetResponse toResponse(FlashcardSet set) {
        return new FlashcardSetResponse(
                set.getId(),
                set.getName(),
                set.getDescription()
        );
    }

    @Transactional
    public FlashcardSetResponse create(FlashcardSetRequest request) {

        User user = getCurrentUser();

        FlashcardSet set = new FlashcardSet();
        set.setName(request.name().trim());
        set.setDescription(request.description());
        set.setUser(user);

        return toResponse(setRepository.save(set));
    }

    @Transactional(readOnly = true)
    public List<FlashcardSetResponse> getAll() {

        User user = getCurrentUser();

        return setRepository.findAllByUser_Id(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public FlashcardSetResponse getById(Long id) {

        User user = getCurrentUser();

        return toResponse(getUserSet(id, user.getId()));
    }

    @Transactional
    public FlashcardSetResponse update(
            Long id,
            FlashcardSetRequest request
    ) {

        User user = getCurrentUser();

        FlashcardSet set = getUserSet(id, user.getId());

        set.setName(request.name().trim());
        set.setDescription(request.description());

        return toResponse(set);
    }

    @Transactional
    public void delete(Long id) {

        User user = getCurrentUser();

        FlashcardSet set = getUserSet(id, user.getId());

        setRepository.delete(set);
    }
}