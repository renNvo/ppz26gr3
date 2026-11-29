package pl.team.memora.dto;

public record StudyFlashcardResponse(
        Long id,
        String front,
        String back,
        int currentIndex,
        int totalFlashcards
) {}