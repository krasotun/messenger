# Трекер задач

Трекер - GitHub Issues репозитория `krasotun/messenger`. Работа с ним идет
через `gh` (`gh issue`, `gh pr`, `gh api`).

## Правила

- Запросы на работу приходят только через issues. PR - место ревью кода и
  обсуждения диффа, а не поверхность для постановки задач: новые требования из
  комментариев к PR превращаются в отдельные issues, а не в тихую доработку.
- Заголовок issue - `[Scope] Description`. Цель, поведение и сценарии - в теле
  issue; спека текущей работы - это сам issue (см. `docs/agents/domain.md`).
- Spec-issue собирает тикеты чек-листом; тикеты заводятся как sub-issues.
  Разметка лейблами - по `docs/agents/triage-labels.md`.
- Ветка, коммиты, PR и порядок ревью - `docs/github-workflow.md`.
- Связь ветки с issue - `gh issue develop <N> --base main --checkout`;
  проверка связи - `gh issue develop --list <N>`.
- Замечания ревью агент читает через
  `gh api repos/krasotun/messenger/pulls/<PR>/comments` и отвечает в тредах,
  исправления кладет отдельным коммитом в ту же ветку.
