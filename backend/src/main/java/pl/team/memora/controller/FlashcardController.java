package pl.team.memora.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import pl.team.memora.dto.FlashcardRequest;
import pl.team.memora.dto.FlashcardResponse;
import pl.team.memora.service.FlashcardService;

import java.util.List;

@RestController
@RequestMapping("/api/sets/{setId}/flashcards")
@RequiredArgsConstructor
public class FlashcardController {

    private final FlashcardService flashcardService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FlashcardResponse create(
            @PathVariable Long setId,
            @Valid @RequestBody FlashcardRequest request
    ) {
        return flashcardService.create(setId, request);
    }

    @GetMapping
    public List<FlashcardResponse> getAll(
            @PathVariable Long setId
    ) {
        return flashcardService.getAll(setId);
    }

    @GetMapping("/{flashcardId}")
    public FlashcardResponse getById(
            @PathVariable Long setId,
            @PathVariable Long flashcardId
    ) {
        return flashcardService.getById(setId, flashcardId);
    }

    @PutMapping("/{flashcardId}")
    public FlashcardResponse update(
            @PathVariable Long setId,
            @PathVariable Long flashcardId,
            @Valid @RequestBody FlashcardRequest request
    ) {
        return flashcardService.update(setId, flashcardId, request);
    }

    @DeleteMapping("/{flashcardId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long setId,
            @PathVariable Long flashcardId
    ) {
        flashcardService.delete(setId, flashcardId);
    }
}