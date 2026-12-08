package pl.team.memora.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import pl.team.memora.dto.QuizAnswerRequest;
import pl.team.memora.dto.QuizHistoryItemResponse;
import pl.team.memora.dto.QuizStepResponse;
import pl.team.memora.service.QuizService;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class QuizController {

    private final QuizService quizService;

    @PostMapping("/sets/{setId}/quiz")
    @ResponseStatus(HttpStatus.CREATED)
    public QuizStepResponse startQuiz(@PathVariable Long setId) {
        return quizService.startQuiz(setId);
    }

    @PostMapping("/quizzes/{quizId}/answer")
    public QuizStepResponse answer(
            @PathVariable Long quizId,
            @RequestBody QuizAnswerRequest request
    ) {
        return quizService.answer(quizId, request);
    }

    @GetMapping("/quizzes/history")
    public List<QuizHistoryItemResponse> getHistory() {
        return quizService.getHistory();
    }
}