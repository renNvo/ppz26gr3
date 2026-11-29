package pl.team.memora.dto;

import java.util.List;

public record StudyResponse(
        Long setId,
        String setName,
        int totalFlashcards,
        List<StudyFlashcardResponse> flashcards
) {}