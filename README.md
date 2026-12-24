# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@0.15.3 create --template minimal --types ts --add prettier eslint --install npm indiecon
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## Смена мероприятия

UnderParty и Индикон используют один проект. Название, даты, площадка и ссылки
редактируются в `src/lib/content/festival.ts`. Для каждого набора в `applications`
укажите название, баннер и ссылку на форму заявки. Спецгости заполняются в
массиве `guests`. Пока список пуст, страница показывает карточки с вопросительными знаками.
Расписание и план площадки заменяются на странице `/info` рядом с `ContentPlaceholder`.

Основной адрес сайта задаётся в `festival.domain`. Адреса API читаются при сборке.
Локально скопируйте [`.env.example`](.env.example) в `.env`. В GitHub Actions укажите
одноимённые переменные репозитория в Settings → Secrets and variables → Actions → Variables.
После изменения адресов пересоберите сайт. Значения `PUBLIC_*` видны посетителям.

- `PUBLIC_SALES_API_URL` — полный HTTPS-адрес API продаж TicketSystem, включая `/api/public/sales/v1`.
  Обязателен для рабочей сборки с включённой продажей.
- `PUBLIC_API_URL` — адрес EventPlatform для голосования, отдельно от TicketSystem.
- `PUBLIC_TIMETABLE_API` — адрес живого расписания без параметров запроса.

Пока голосование и живое расписание отключены, их адреса можно оставить пустыми.

Оформление главной, галерея и заглушки спецгостей лежат в `src/lib/assets/underparty`,
фото организаторов — в `src/lib/assets/team`. Vite версионирует URL импортированных
изображений в сборке, поэтому для замены можно сохранить имя исходного файла.
Фото новых спецгостей импортируйте в `festival.ts` и передавайте в поле `image`.
Архив и изображения с постоянными публичными адресами лежат в `static/imgs/underparty`.
При смене логотипа обновите и `static/favicon.ico` для вкладок с фотографиями.
В галерее используются уменьшенные WebP и отложенная загрузка.

## Покупка билетов

Оформление находится на `/tickets`, статус заказа — на `/tickets/result`.
Для покупки нужны HTTPS и Web Crypto. Для Safari 14 UUID создаётся через `crypto.getRandomValues()`.

Описания и цвета сердец задаются в `ticketFeatures` по ID вида билета из TicketSystem.
Для нескольких дат одной категории используйте один объект описания. В `included`
перечислите включённые позиции, в `extra` — дополнения, отмеченные плюсом.
Даты, цены и доступность сайт получает из каталога.

Для включения продажи замените поле `sales` в [festival.ts](src/lib/content/festival.ts)
и пересоберите сайт командой `npm run build`. Пример с условными значениями

```ts
sales: {
    saleKey: "0123456789abcdef0123456789abcdef",
    eventId: 123,
    paymentOrigins: ["https://payment.example.org"],
},
```

`saleKey` — публичный ключ продажи, `eventId` — ID мероприятия в TicketSystem.
В `paymentOrigins` укажите разрешённые HTTPS-адреса платёжной формы без пути и
завершающего слеша, как в `TICKETSYSTEM_SALES_ALFA_PAYMENT_ORIGINS`. Пароли и ключи
банка хранятся только на сервере.

В рабочей сборке Яндекс Метрика и Вебвизор запускаются после согласия, в том числе
во время продаж. Выбор можно изменить в футере. Просмотры передаются без строки
запроса и фрагмента URL. При добавлении полей покупателя помечайте их
`ym-disable-keys`, а блоки с данными заказа — `ym-hide-content`. При проверках
на стенде, в E2E и на GitHub Pages счётчик отключён.

Срок полного возврата задаётся в `festival.refundDeadline`, адрес для обращений — в
`festival.contact`. Сверьте их с документами организатора. Тот же адрес укажите
в `TICKETSYSTEM_SALES_MAIL_SUPPORT_EMAIL` для текста письма и заголовка Reply-To.

Тексты организатора публикуются из Markdown. В [оферту](src/lib/content/legal/offer.md)
включены [правила посещения](src/lib/content/legal/event-rules.md), которые также
показываются отдельно на `/event-rules`. [Политика обработки персональных данных](src/routes/privacy-policy/text.md)
публикуется на `/privacy-policy`. Покупатель отмечает согласие после расчёта стоимости.
Со страницы оплаченного заказа можно открыть `/offer#refund`.

На стенде и в E2E API продаж всегда работает на домене самой витрины.
В TicketSystem задайте точный HTTPS-адрес витрины в `TICKETSYSTEM_SALES_PUBLIC_ORIGIN`.
Выкладывайте содержимое ветки `build` вместе с `.htaccess`, сохраняя каталог `ticketshop/` на сервере.
Worker пишет `/ticketshop/catalog/<saleKey>.json` и PNG в web-корень витрины независимо от её сборки.
Страница заказа получает список доступных билетов из статуса после проверки секрета.
PNG загружаются по одному из `/ticketshop/catalog/tickets/` только при открытии или выборе билета.
Для просмотра и скачивания используется один файл. Прямая ссылка открывает его любому получателю
до очистки на сервере. Первоначальные билеты доступны до суток, исправления приходят по почте.
Лимит корзины приходит в обязательном поле `maxTickets`. Опубликуйте каталог
актуальной версией TicketSystem перед включением checkout.
Для размещения сайта в подкаталоге задайте `BASE_PATH`.

При `sales: null` страница билетов показывает ссылку из `festival.ticketsUrl`
или анонс начала продаж. Локальная разработка и GitHub Pages (`--mode pages`)
всегда собираются без встроенной продажи. Для Pages workflow задаёт путь и адрес сайта.
Для стенда Timeweb (`--mode stage`) и браузерных тестов (`--mode e2e`) скрипты
TicketSystem передают `PUBLIC_BASE_URL`, `PUBLIC_SALES_KEY` и `PUBLIC_SALES_EVENT_ID`.
Адрес тестовой платёжной формы выбирается по режиму сборки.
