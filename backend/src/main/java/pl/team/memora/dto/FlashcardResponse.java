package pl.team.memora.dto;

public record FlashcardResponse(
        Long id,
        String front,
        String back,
        Long flashcardSetId
) {}