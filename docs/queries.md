# Запити

Для кожного аналітичного запиту: бізнес-питання, SQL, пояснення, приклад виводу. Приклад виводу вставляйте з реального запуску (`npm run demo` або тест), не вигадуйте.

Усі запити виконуються через `sql(text, params)` з `src/shared/sql.ts` (параметризовано).

## Заклади й модерація (Олег)

### Запит 1: Рейтинг закладів усередині міста

**Бізнес-питання:** які заклади найкращі в кожному місті за середньою оцінкою відгуків?

**Файл:** `src/venues/analytics.ts`, функція `venueRatingByCity`

**SQL-запит:**

```sql
WITH stats AS (
  SELECT v.venue_id, v.name AS venue, c.name AS city,
         ROUND(AVG(r.rating)::numeric, 2)::float AS avg_rating,
         COUNT(r.review_id)::int AS reviews
  FROM venue v
  JOIN city c ON c.city_id = v.city_id
  JOIN review r ON r.venue_id = v.venue_id AND r.status = 'visible'
  WHERE v.status = 'approved'
  GROUP BY v.venue_id, v.name, c.name
)
SELECT city, venue, avg_rating, reviews,
       RANK() OVER (PARTITION BY city ORDER BY avg_rating DESC)::int AS rank_in_city
FROM stats
ORDER BY city, rank_in_city;
```

**Пояснення:**
- CTE `stats` об'єднує `venue`, `city`, `review` (3 таблиці) і рахує середню оцінку та кількість відгуків
- враховуються лише схвалені заклади й видимі відгуки
- віконна функція `RANK() OVER (PARTITION BY city ...)` нумерує заклади всередині кожного міста
- каст `::float` і `::int` потрібен, бо драйвер повертає `numeric` і `bigint` рядками

**Приклад виводу:** _(вставити з реального запуску)_

| city | venue | avg_rating | reviews | rank_in_city |
|---|---|---|---|---|
| | | | | |

## Відгуки й коментарі (Андрій)

### Запит: середня оцінка закладу по місяцях

**Бізнес-питання:** як змінюється середня оцінка закладу від місяця до місяця: заклад стає кращим чи гіршим?

**Файл:** `src/reviews/analytics.ts`, функція `monthlyRatingTrend(venueId?)`

**SQL-запит:**

```sql
WITH monthly AS (
  SELECT r.venue_id, v.name AS venue,
         DATE_TRUNC('month', r.created_at AT TIME ZONE 'Europe/Kyiv') AS month_start,
         COUNT(*)::int AS reviews,
         ROUND(AVG(r.rating)::numeric, 2) AS avg_rating
  FROM review r
  JOIN venue v ON v.venue_id = r.venue_id
  WHERE r.status = 'visible' AND v.status = 'approved'
    AND ($1::int IS NULL OR r.venue_id = $1::int)
  GROUP BY r.venue_id, v.name, month_start
)
SELECT venue_id, venue, TO_CHAR(month_start, 'YYYY-MM') AS month, reviews,
       avg_rating::float AS avg_rating,
       (LAG(avg_rating) OVER w)::float AS prev_avg,
       (avg_rating - LAG(avg_rating) OVER w)::float AS change
FROM monthly
WINDOW w AS (PARTITION BY venue_id ORDER BY month_start)
ORDER BY venue_id, month_start;
```

**Пояснення:**
- CTE `monthly` об'єднує `review` і `venue` та групує видимі відгуки схвалених закладів по закладу й місяцю; `DATE_TRUNC('month', ...)` обрізає дату до першого числа місяця
- місяць береться за київським часом (`AT TIME ZONE 'Europe/Kyiv'`), інакше відгук о 00:30 першого числа потрапив би в попередній місяць через UTC
- `LAG(avg_rating) OVER w` повертає середню оцінку попереднього місяця того самого закладу; `PARTITION BY venue_id` не дає LAG перескочити на інший заклад
- `change` це різниця з попереднім місяцем; для першого місяця закладу `prev_avg` і `change` дорівнюють `NULL`
- параметр `$1` необов'язковий: `NULL` повертає всі заклади, число лише один заклад
- каст `::float` і `::int` потрібен, бо драйвер повертає `numeric` і `bigint` рядками

**Приклад виводу:** `npm run db:seed`, потім `monthlyRatingTrend()`; скорочено, показані заклади 1, 2, 3 і 15 (усього 18 рядків)

| venue_id | venue | month | reviews | avg_rating | prev_avg | change |
|---|---|---|---|---|---|---|
| 1 | Шаурма на Подолі | 2026-03 | 2 | 5.5 | null | null |
| 1 | Шаурма на Подолі | 2026-04 | 2 | 7.5 | 5.5 | 2 |
| 1 | Шаурма на Подолі | 2026-05 | 1 | 9 | 7.5 | 1.5 |
| 2 | Львівський лаваш | 2026-03 | 2 | 6.5 | null | null |
| 2 | Львівський лаваш | 2026-04 | 1 | 5 | 6.5 | -1.5 |
| 2 | Львівський лаваш | 2026-05 | 2 | 3.5 | 5 | -1.5 |
| 3 | Причал | 2026-03 | 2 | 7.5 | null | null |
| 3 | Причал | 2026-04 | 1 | 8 | 7.5 | 0.5 |
| 15 | Львівська хвиля | 2026-03 | 1 | 8 | null | null |
| 15 | Львівська хвиля | 2026-04 | 1 | 1 | 8 | -7 |

Заклад 1 покращується (+2, +1.5), заклад 2 погіршується (-1.5 двічі), у закладу 15 різке падіння на 7 балів.

### Інші сценарії зрізу

| Що | Функція | Як зроблено |
|---|---|---|
| Створення | `createReviewWithPhotos` (`service.ts`) | одна транзакція: перевірка закладу (`approved`) і автора (не в `USER_DELETION`), `REVIEW`, `PHOTO`, `PHOTO_REVIEW`; повторний відгук на той самий заклад ловить `UNIQUE (venue_id, user_id)` і дає `ConflictError`, фото не лишаються |
| Оновлення | `editReview` (`service.ts`) | оптимістичне блокування: `UPDATE ... WHERE review_id = $1 AND updated_at = $2` через `updateAndCount`, `0` рядків означає, що відгук уже хтось змінив (`ConflictError`) |
| Видалення | `deleteReview` (`service.ts`) | автор або модератор; рядок блокується `FOR UPDATE`, далі видаляються скарги на відгук і його коментарі та фото відгуку, потім сам відгук (коментарі йдуть каскадом); без цього порядку відкладені тригери «exactly one target» відкотять транзакцію |
| SELECT | `latestVenueReviews` (`repository.ts`) | видимі відгуки закладу, нові першими (`created_at DESC, review_id DESC`), `limit/offset` і загальна кількість |
| SELECT | `userFavorites` (`repository.ts`) | обрані заклади користувача з назвою й адресою, нові першими, з пагінацією |

## Власники, реклама, акаунти (Роман)

### Запит: CTR акцій по закладах

**Бізнес-питання:**
**SQL-запит:**
**Пояснення:**
**Приклад виводу:**
