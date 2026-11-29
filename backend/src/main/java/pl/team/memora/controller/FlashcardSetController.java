package pl.team.memora.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import pl.team.memora.dto.FlashcardSetRequest;
import pl.team.memora.dto.FlashcardSetResponse;
import pl.team.memora.service.FlashcardSetService;

import java.util.List;

@RestController
@RequestMapping("/api/sets")
public class FlashcardSetController {

    private final FlashcardSetService setService;

    public FlashcardSetController(FlashcardSetService setService) {
        this.setService = setService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FlashcardSetResponse create(
            @Valid @RequestBody FlashcardSetRequest request
    ) {
        return setService.create(request);
    }

    @GetMapping
    public List<FlashcardSetResponse> getAll() {
        return setService.getAll();
    }

    @GetMapping("/{id}")
    public FlashcardSetResponse getById(
            @PathVariable Long id
    ) {
        return setService.getById(id);
    }

    @PutMapping("/{id}")
    public FlashcardSetResponse update(
            @PathVariable Long id,
            @Valid @RequestBody FlashcardSetRequest request
    ) {
        return setService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long id
    ) {
        setService.delete(id);
    }
}