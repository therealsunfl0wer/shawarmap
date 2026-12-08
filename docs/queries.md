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

**Бізнес-питання:**
**SQL-запит:**
**Пояснення:**
**Приклад виводу:**

## Власники, реклама, акаунти (Роман)

### Запит: CTR акцій по закладах

**Бізнес-питання:**
**SQL-запит:**
**Пояснення:**
**Приклад виводу:**
