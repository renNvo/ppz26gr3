package pl.team.memora.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FlashcardSetRequest(

        @NotBlank(message = "Nazwa zestawu nie może być pusta")
        @Size(max = 255)
        String name,

        @Size(max = 1000)
        String description

) {}