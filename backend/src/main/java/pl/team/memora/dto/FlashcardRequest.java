package pl.team.memora.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FlashcardRequest(

        @NotBlank(message = "Przód fiszki nie może być pusty")
        @Size(max = 2000)
        String front,

        @NotBlank(message = "Tył fiszki nie może być pusty")
        @Size(max = 2000)
        String back

) {}