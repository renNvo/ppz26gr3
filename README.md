# Memora — Fiszki, quizy i rywalizacja w jednym miejscu

Aplikacja webowa wspomagająca naukę poprzez tworzenie zestawów fiszek, samodzielne powtórki oraz interaktywne quizy na żywo (inspirowane mechaniką Kahoota). Projekt realizowany jest wyłącznie jako aplikacja przeglądarkowa.

---

## Cel i główne funkcjonalności

* **Konto użytkownika:** Rejestracja i bezpieczne logowanie oparte na tokenach JWT.
* **Zarządzanie materiałami:** Tworzenie, edycja i usuwanie zestawów fiszek (przód/tył).
* **Tryb nauki:** Samodzielne przeglądanie fiszek i odkrywanie odpowiedzi.
* **Quizy indywidualne:** Rozwiązywanie testów na podstawie wybranych zestawów wraz z podsumowaniem wyników i historią postępów.
* **Quizy na żywo (Live Lobby):** Prowadzący generuje pokój z unikalnym kodem (np. `MEMORA42`), do którego dołączają uczestnicy. Pytania i ranking aktualizują się w czasie rzeczywistym.

---

## Stack technologiczny

### Backend
* **Java 21** + **Spring Boot**
* **Spring Web** (REST API)
* **Spring Security + JWT** (autoryzacja i uwierzytelnianie)
* **Spring Data JPA / Hibernate**
* **WebSocket + STOMP** (komunikacja w czasie rzeczywistym dla quizów na żywo)
* **Maven** (zarządzanie zależnościami)

### Frontend
* **React** + **TypeScript**
* **Tailwind CSS**

### Baza danych i narzędzia
* **PostgreSQL**
* **JUnit 5 + Mockito** (testy backendu)
* **Git + GitHub**

---

## Uruchomienie lokalne (bez Dockera)

Aby uruchomić projekt lokalnie, upewnij się, że masz zainstalowane: **Java 21**, **Node.js (v18+)**, **Maven** oraz **PostgreSQL**.

### 1. Baza danych (PostgreSQL)
1. Uruchom serwer PostgreSQL na domyślnym porcie `5432`.
2. Utwórz bazę danych o nazwie `memora` (np. w pgAdminie lub terminalu):
   ```sql
   CREATE DATABASE memora;
