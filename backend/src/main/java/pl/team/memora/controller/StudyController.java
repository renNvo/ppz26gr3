package pl.team.memora.controller;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.*;

import pl.team.memora.dto.StudyFlashcardResponse;
import pl.team.memora.dto.StudyResponse;
import pl.team.memora.service.StudyService;

@RestController
@RequestMapping("/api/sets/{setId}/study")
@RequiredArgsConstructor
public class StudyController {

    private final StudyService studyService;

    @GetMapping
    public StudyResponse startStudy(
            @PathVariable Long setId
    ) {
        return studyService.startStudy(setId);
    }

    @GetMapping("/{index}")
    public StudyFlashcardResponse getFlashcard(
            @PathVariable Long setId,
            @PathVariable int index
    ) {
        return studyService.getFlashcard(setId, index);
    }
}