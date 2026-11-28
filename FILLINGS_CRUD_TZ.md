# ТЗ: CRUD начинений (Frontend, SweetStory)

**Версия 2** — адаптировано под текущую архитектуру проекта (Zod-DTO, единый слой авторизации, общая модалка, тонкие страницы-обёртки).

---

## 0. Что изменилось с момента предыдущей версии ТЗ

| Было в ТЗ v1 | Стало в архитектуре проекта |
| --- | --- |
| Ручные guard’ы и приведение типов «на глаз» | Zod-схемы в `src/lib/schemas/` + мапперы вроде `toProduct()` |
| Свой `requireAdminBackendHeaders()` | Единый DAL `src/lib/backendAuth.ts`: `requireUser()`, `requireAdmin()`, `getBackendContext()`, `getBackendUrl()` |
| Ручной confirm-диалог на странице товара | Единый доступный `src/components/ui/Modal.tsx` |
| Две большие формы товара | Один `src/components/admin/AdminProductForm.tsx`, страницы — тонкие обёртки |
| Проверка прав в `(admin)/layout.tsx` | Layout и `proxy.ts` — только UX; реальная проверка **внутри каждой Server Action** |
| Старый `id: number` | Канонические ID сущностей — `string`, конвертация на границе API |
| Тесты не описаны | `npm test` = встроенный `node:test`, файлы `*.test.mts`, без новых dev-зависимостей |

Новые зависимости **не нужны**: `zod` уже лежит в `dependencies`, UI-библиотека не требуется.

---

## 1. Контекст

На бэкенде уже реализован справочник начинений: создание, обновление, удаление, получение списка и получение по ID.

Задача — **только CRUD начинений в админке**. Админ должен управлять начинками через интерфейс, не обращаясь к API вручную и не правя код.

Результат должен повторять уже принятые в проекте решения: валидация на границе, канонический DTO, серверная проверка прав, единая модалка, понятные error state.

---

## 2. Что НЕ входит в эту таску

- формула расчёта цены торта/заказа;
- выбор начинки при создании/изменении товара и при оформлении заказа;
- статусы заказов и справочник украшений (отдельные задачи);
- специальная логика удаления начинки, используемой в товарах/заказах: если бэк вернёт ошибку — просто показываем её пользователю;
- **изменение `src/domain/pricing.ts` в рамках этой таски** (см. §12): сейчас цены начинок заданы статическим массивом `cakeFillings`, и замена его на данные CRUD — отдельный шаг с обновлением тестов.

Если в будущем понадобится выбор начинки у торта — отдельная таска, которая будет использовать сервисы из этого ТЗ.

---

## 3. API-контракт

Базовый адрес берётся **только** через `getBackendUrl()` из `src/lib/backendAuth.ts` (переменная `BACKEND_URL`). Прямого чтения `process.env.BACKEND_URL` в новых файлах нет.

### 3.1. Создать начинку

`POST /api/admin/fillings`

```json
{
  "name": "Шоколадная",
  "description": "Классическая шоколадная начинка",
  "price": 150.00
}
```

Ответ `201 Created`:

```json
{
  "status": "CREATED",
  "filling": {
    "id": 1,
    "name": "Шоколадная",
    "description": "Классическая шоколадная начинка",
    "price": 150.00
  }
}
```

### 3.2. Обновить начинку

`PUT /api/admin/fillings/{id}` → `PUT /api/admin/fillings/1`

Тело — то же, что у создания. Ответ `200 OK`:

```json
{ "message": "Filling updated successfully" }
```

### 3.3. Удалить начинку

`DELETE /api/admin/fillings/{id}`, тело не отправляется. Ответ `200 OK`:

```json
{ "message": "Filling deleted successfully" }
```

### 3.4. Список начинений

`GET /api/fillings` → `200 OK`:

```json
{
  "fillings": [
    { "id": 1, "name": "Шоколадная", "description": "…", "price": 150.00 },
    { "id": 2, "name": "Ванильная", "description": "…", "price": 120.00 }
  ]
}
```

### 3.5. Начинка по ID

`GET /api/fillings/{id}` → `200 OK`:

```json
{ "id": 1, "name": "Шоколадная", "description": "…", "price": 150.00 }
```

### 3.6. Правила границы

Ответ бэкенда всегда принимается как `unknown` и проверяется Zod-схемой. Допускать:

- `id` — число **или** непустая числовая строка → канонический `string`;
- `price` — число **или** числовая строка → конечное число;
- `status` в ответе создания может отсутствовать;
- в теле ошибки — `message` и/или `detail` произвольной вложенностью не гарантируется; брать только строковые поля.

---

## 4. Текущее состояние проекта (что переиспользуем)

- `src/lib/backendAuth.ts` — `AuthError`, `ForbiddenError`, `requireUser()`, `requireAdmin()`, `getBackendContext()`, `getBackendUrl()`. Помечен `import "server-only"`, токены никогда не попадают в клиент.
- `src/lib/schemas/product.ts` — образец Zod-схемы ответа, схемы входа и маппера `toProduct()`.
- `src/types/product.ts` — канонический DTO; старые имена типов в `src/types/*` — алиасы для совместимости.
- `src/lib/galary.ts` — образец публичного чтения: `"use server"`, `cache: "no-store"`, Zod-проверка массива.
- `src/lib/throwError.ts` — синхронный `throwRequestError(action, response)` (только HTTP-статус). Сигнатуру **не менять**, иначе сломаются существующие вызовы.
- `src/components/ui/Modal.tsx` — единственная модалка: focus trap, Escape, клик по фону, возврат фокуса, `aria-modal`/`labelledby`/`describedby`.
- `src/components/admin/AdminProductForm.tsx` — образец одной формы на два режима (`create`/`edit`) с экспортируемыми `validate*`/`clean*` хелперами.
- `src/app/(admin)/admin/product_card/[id]/actions.ts` — образец мутации: `getBackendContext({ role: "admin", json: true })`, Zod-парсинг, `encodeURIComponent(id)`, `cache: "no-store"`.
- `src/components/admin/AdminSidebar.tsx` — меню админки, активность через `pathname === item.href` и `aria-current`.
- `src/proxy.ts` и `src/app/(admin)/layout.tsx` — **только UX-фильтры**; Server Action доступна прямым POST, поэтому права проверяются внутри action.
- `npm test` — встроенный `node:test`; `npm run lint`, `npm run build` должны оставаться зелёными.

---

## 5. Файлы, которые нужно создать/изменить

### Новые

```text
src/types/filling.ts
src/lib/schemas/filling.ts
src/lib/fillings.ts
src/services/FillingService.ts
src/app/(admin)/admin/fillings/actions.ts
src/app/(admin)/admin/fillings/page.tsx
src/components/admin/FillingsManager.tsx
src/lib/schemas/filling.test.mts
```

### Изменить

```text
src/lib/throwError.ts            (добавить helper, не меняя сигнатуру дефолтного экспорта)
src/components/admin/AdminSidebar.tsx
package.json                     (расширить glob скрипта test)
```

---

## 6. Детальные шаги

### 6.1. Канонический DTO — `src/types/filling.ts`

По образцу `src/types/product.ts`: внутри приложения ID — строка, цена за килограмм называется `pricePerKg` (так же, как в `src/domain/pricing.ts`). Поле `price` остаётся **только в API-контракте** бэкенда.

```ts
export type Filling = {
  id: string;
  name: string;
  description: string;
  pricePerKg: number;
};

export type FillingInput = {
  name: string;
  description: string;
  pricePerKg: number;
};
```

Обратная совместимость со старым ТЗ: если где-то понадобится старое имя, добавить алиас
`export type LegacyFilling = Filling & { price: number }` и маппер `price: pricePerKg`. Новый код использует только `Filling`.

---

### 6.2. Zod-схемы и маппер — `src/lib/schemas/filling.ts`

Полностью повторяет стиль `src/lib/schemas/product.ts`:

```ts
import { z } from "zod";

import type { Filling } from "@/types/filling";

const numeric = z
  .union([z.number(), z.string().trim().min(1)])
  .transform((value) => Number(value))
  .pipe(z.number().finite());

const id = z.union([z.string().min(1), z.number()]).transform(String);

/** Ответ бэкенда: цена называется price и может прийти строкой. */
export const FillingApiSchema = z.object({
  id,
  name: z.string().trim().min(1),
  description: z.string().trim().default(""),
  price: numeric.pipe(z.number().nonnegative()),
});

export const FillingsListApiSchema = z.object({
  fillings: z.array(FillingApiSchema),
});

export const CreateFillingResponseApiSchema = z.object({
  status: z.literal("CREATED").optional().default("CREATED"),
  filling: FillingApiSchema,
});

export const FillingMessageApiSchema = z.object({
  message: z.string().optional(),
  detail: z.string().optional(),
});

/** Граница клиент → Server Action и одновременно форма админки. */
export const FillingInputSchema = z.object({
  name: z.string().trim().min(1, "Укажите название начинки").max(100),
  description: z.string().trim().max(500, "Описание слишком длинное"),
  pricePerKg: numeric.pipe(z.number().nonnegative("Цена не может быть отрицательной")),
});

export type FillingApi = z.infer<typeof FillingApiSchema>;
export type FillingInput = z.infer<typeof FillingInputSchema>;
/** Значения формы до трансформаций Zod (цена — строка из input). */
export type FillingRequest = z.input<typeof FillingInputSchema>;

export function toFilling(api: FillingApi): Filling {
  return {
    id: api.id,
    name: api.name,
    description: api.description,
    pricePerKg: api.price,
  };
}
```

Требования:

- клиентская форма и сервер используют **одну и ту же схему** `FillingInputSchema`;
- в теле запроса к бэку отправляется `{ name, description, price }`, где `price = values.pricePerKg`;
- `description` может быть пустым, `name` — нет;
- лимиты длин те же, что и в продуктовой форме: 100 / 500 символов.

---

### 6.3. Ошибки бэкенда — `src/lib/throwError.ts`

Дефолтный `throwRequestError` остаётся как есть. Добавить рядом асинхронный helper для новых действий:

```ts
export async function throwRequestErrorWithBody(
  action: string,
  response: Response,
): Promise<never> {
  let detail = "";

  try {
    const raw: unknown = await response.json();
    if (raw && typeof raw === "object") {
      const body = raw as Record<string, unknown>;
      const message = body.message ?? body.detail;
      if (typeof message === "string") detail = message;
    }
  } catch {
    detail = "";
  }

  throw new Error(
    detail ? `${action}: ${detail}` : `${action} (HTTP ${response.status})`,
  );
}
```

- вызывать только с `await`: `await throwRequestErrorWithBody("Не удалось создать начинку", response)`;
- в UI показывать **только** результат работы helper’а; сырой `response.text()`/стек бэкенда не отображать;
- `AuthError` и `ForbiddenError` из `backendAuth.ts` пробрасываются как есть и превращаются в понятное сообщение на клиенте (§6.6).

---

### 6.4. Публичное чтение — `src/lib/fillings.ts`

Файл с `"use server"`, по образцу `src/lib/galary.ts`:

```ts
export async function listFillings(): Promise<Filling[]>;
export async function getFillingById(id: string): Promise<Filling | null>;
```

Требования:

- базовый URL — `getBackendUrl()`; заголовки `{ Accept: "application/json" }`, авторизация не нужна для публичного `GET`;
- если бэкенд потребует сессию — заменить на `getBackendContext()` без `role: "admin"`;
- `GET /api/fillings` → `FillingsListApiSchema.safeParse`, маппинг `toFilling`;
- `GET /api/fillings/{id}` → `FillingApiSchema`, `404` → `null`, `encodeURIComponent(id)`;
- везде `cache: "no-store"`;
- невалидный ответ → `new Error("Backend вернул начинки в неверном формате.")`;
- `getFillingById` делать для полноты контракта, но UI грузить список одним запросом (без N+1).

---

### 6.5. Админские мутации — `src/app/(admin)/admin/fillings/actions.ts`

Файл с `"use server"`. Экспортировать только асинхронные функции:

```ts
export async function createFilling(input: FillingInput): Promise<Filling>;
export async function updateFilling(id: string, input: FillingInput): Promise<void>;
export async function deleteFilling(id: string): Promise<void>;
```

Порядок в каждой мутации **обязателен**:

1. `const { backendUrl, headers } = await getBackendContext({ role: "admin", json: true })` — до валидации и до запроса. Для `deleteFilling` `json: true` не нужен.
2. Проверить ID: непустая строка (`id.trim()`), в URL — `encodeURIComponent(id)`.
3. `const values = FillingInputSchema.parse(input)` — лишние поля отбрасываются, строки тримятся.
4. `fetch(..., { cache: "no-store" })` с телом `{ name, description, price: values.pricePerKg }`.
5. `if (!response.ok) await throwRequestErrorWithBody(...)`.
6. Успешный ответ creations проверять через `CreateFillingResponseApiSchema`, мутации — через `FillingMessageApiSchema` (или просто не читать тело, если оно не нужно).
7. `revalidateFillingPaths()`.

Общий хелпер в том же файле (не экспортируется):

```ts
function revalidateFillingPaths() {
  revalidatePath("/admin/fillings");
  revalidatePath("/admin/product_card/new");
  revalidatePath("/admin/product_card/[id]", "page");
  revalidatePath("/product_card/[id]", "page");
}
```

Это не добавляет интеграции с товарами, но страховка от устаревшего кэша после изменений справочника.

Запрещено: читать куки вручную, передавать токены в клиент, вызывать `/api/admin/fillings` из браузера, возвращать `Response` из action.

---

### 6.6. Клиентский фасад — `src/services/FillingService.ts`

Тонкий слой между UI и server functions; включает нормализацию ошибок:

```ts
"use client";

import {
  createFilling,
  deleteFilling,
  updateFilling,
} from "@/app/(admin)/admin/fillings/actions";
import { listFillings } from "@/lib/fillings";
import type { Filling, FillingInput } from "@/types/filling";

export function getFillingErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Не удалось выполнить действие. Попробуйте ещё раз.";
}

export async function fetchFillings(): Promise<Filling[]> {
  return listFillings();
}

export async function saveFilling(
  id: string | null,
  input: FillingInput,
): Promise<Filling | void> {
  return id ? updateFilling(id, input) : createFilling(input);
}

export async function removeFilling(id: string): Promise<void> {
  await deleteFilling(id);
}
```

Почему фасад, а не прямой импорт actions в компонент: единое место для сообщений об ошибках и будущих оптимистичных обновлений; компонент не знает, откуда именно приходят данные.

---

### 6.7. UI — `src/components/admin/FillingsManager.tsx`

Один клиентский компонент (`"use client"`), по образцу `AdminProductForm`:

**Состояние**

```ts
type FillingFormValues = {
  name: string;
  description: string;
  pricePerKg: string;
};

const [fillings, setFillings] = useState<Filling[]>([]);
const [isLoading, setIsLoading] = useState(true);
const [loadError, setLoadError] = useState("");

const [isFormOpen, setIsFormOpen] = useState(false);
const [editingId, setEditingId] = useState<string | null>(null);
const [form, setForm] = useState<FillingFormValues>({ name: "", description: "", pricePerKg: "" });
const [formError, setFormError] = useState("");
const [isSaving, setIsSaving] = useState(false);

const [deletingId, setDeletingId] = useState<string | null>(null);
const [deleteError, setDeleteError] = useState("");
const [isDeleting, setIsDeleting] = useState(false);
```

**Валидация** — экспортируемые хелперы, как в `AdminProductForm`:

```ts
export function validateFillingForm(values: FillingFormValues): string | null {
  const parsed = FillingInputSchema.safeParse({
    name: values.name,
    description: values.description,
    pricePerKg: values.pricePerKg,
  });
  return parsed.success ? null : parsed.error.issues[0]?.message ?? "Проверьте поля формы.";
}

export function toFillingInput(values: FillingFormValues): FillingInput {
  return FillingInputSchema.parse(values);
}
```

**Загрузка**: `fetchFillings()` в `useEffect`; флаг `active`/`isCurrent`, error state с кнопкой «Повторить», `finally` снимает `isLoading`. Как и в других страницах, чтение **не удаляет** данные — двойной mount в dev не должен ломать экран.

**Элементы UI**

- заголовок «Начинки» и кнопка «Добавить начинку»;
- таблица/список: ID, название, описание, цена, «Изменить», «Удалить»;
- пустое состояние: «Начинки пока не добавлены» + кнопка добавления;
- форма создания/редактирования в `Modal`:
  - `name` — `input type="text"`, `required`, `maxLength={100}`;
  - `description` — `textarea`, `maxLength={500}`;
  - `pricePerKg` — `input type="number"`, `min="0"`, `step="0.01"`, `required`;
  - кнопки «Сохранить» / «Отмена», `disabled={isSaving}`;
- модалка удаления тоже `Modal`: название начинки, «Отмена» / «Удалить», `disabled={isDeleting}`;
- обе модалки получают `labelledBy`/`describedBy`, `data-autofocus` на кнопке закрытия; **никаких ручных `useEffect` для Escape и блокировки скролла**.

**Обновление списка после мутаций**

- `createFilling` возвращает DTO → `[...fillings, created]`;
- `updateFilling` возвращает `void` → заменить запись локально с помощью `toFillingInput(form)` и `editingId` (или повторный `fetchFillings()`);
- `deleteFilling` → убрать строку **только после успешного `await`**; при ошибке список не трогать, показать `deleteError` в модалке;
- после успешной мутации вызвать `router.refresh()`, формы закрыть, ошибки сбросить.

Стили — принятые в админке: `rounded-2xl border border-border bg-brand-surface p-5 shadow-sm`, контрастные токены `brand-*` из `src/app/globals.css` менять не нужно.

---

### 6.8. Страница — `src/app/(admin)/admin/fillings/page.tsx`

Тонкая обёртка без бизнес-логики:

```tsx
import FillingsManager from "@/components/admin/FillingsManager";

export default function AdminFillingsPage() {
  return <FillingsManager />;
}
```

Если нужна общая обводка контента — как у других админ-страниц (`min-h-page-below-admin-header`, `px-7 py-6`), но состояние и запросы остаются в компоненте.

---

### 6.9. Пункт меню — `src/components/admin/AdminSidebar.tsx`

```ts
{ name: "Начинки", href: "/admin/fillings", icon: Layers3 },
```

Импорт иконки — из `lucide-react`. Логика `aria-current` и подсветки уже реализована.

---

### 6.10. Тесты — `src/lib/schemas/filling.test.mts`

Встроенный `node:test`, без новых зависимостей. Минимальный набор:

- `id` из числа и из строки даёт один и тот же `string`;
- `price` строкой `"150.00"` превращается в число;
- пустое имя и отрицательная цена не проходят `FillingInputSchema`;
- `toFilling()` переносит `price` в `pricePerKg`;
- `CreateFillingResponseApiSchema` принимает ответ без `status`.

В `package.json` расширить glob:

```json
"test": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/domain/*.test.mts src/lib/*.test.mts"
```

Импорт в тесте — относительный (`./filling.ts`), как в `src/domain/pricing.test.mts`: псевдоним `@/` в `node:test` не резолвится.

---

## 7. Безопасность

- Права проверяются в каждой мутации через `getBackendContext({ role: "admin" })`; `proxy.ts` и layout — только UX.
- Аргументы Server Action и данные форм не считаются доверенными: `FillingInputSchema.parse` на сервере обязателен, даже если клиент уже проверил.
- Токены и куки бэкенда остаются в server-only модулях; в клиент уходит только DTO.
- Пользователю показывается сообщение из `message`/`detail` или fallback с HTTP-статусом; внутренние детали ответа не раскрываются.
- `/api/admin/fillings` не вызывается из браузера напрямую.
- Не хранить токены в `localStorage`/`sessionStorage`.

---

## 8. Кэш и обновление данных

1. Все запросы — `cache: "no-store"`, `cacheComponents` не включён.
2. В мутациях — `revalidatePath()` по §6.5.
3. На клиенте — обновление локального `useState` + `router.refresh()`.
4. Если позже включат `use cache`, добавить тег `fillings` и `updateTag("fillings")` в тех же мутациях.

---

## 9. Крайние случаи

| Ситуация | Поведение |
| --- | --- |
| Дубликат названия | Frontend уникальность не проверяет; ошибку бэка показывает `throwRequestErrorWithBody` |
| Ошибка удаления | Сообщение в модалке, строка остаётся в списке |
| Пустой список | Понятное пустое состояние и кнопка «Добавить начинку» |
| Сессия истекла / нет прав | `AuthError` / `ForbiddenError` превращаются в понятное сообщение формы |
| Некорректный ответ бэка | Zod safeParse → «Backend вернул начинки в неверном формате» |
| `404` в `getFillingById` | `null`, без падения |
| Двойной mount в dev | Чтение списка идемпотентно; никаких одноразовых «consume» при загрузке |
| Старый числовой ID | Полученный из URL/бэка ID приводится к `string` в маппере, в action приходит строка |

---

## 10. Чек-лист приёмки

### Создание

- [ ] Форма открывается по кнопке «Добавить начинку».
- [ ] Пустое название и отрицательная цена блокируются **до** отправки (Zod-сообщение).
- [ ] Сервер повторно валидирует данные даже при обходе клиента.
- [ ] `POST` уходит на `/api/admin/fillings` с полем `price`.
- [ ] Успешный ответ добавляет строку в список без перезагрузки страницы, форма закрывается.

### Редактирование

- [ ] «Изменить» открывает ту же форму с текущими значениями (`mode` задаётся `editingId`).
- [ ] `PUT` уходит на `/api/admin/fillings/{id}` с `encodeURIComponent`.
- [ ] После успеха список показывает обновлённые данные.
- [ ] Отмена ничего не меняет и возвращает фокус.

### Удаление

- [ ] Открывается `Modal` с названием начинки.
- [ ] Escape и клик по фону закрывают окно; фокус возвращается на кнопку удаления.
- [ ] Отмена ничего не удаляет.
- [ ] Успешный `DELETE` убирает строку из списка.
- [ ] Ошибка бэка отображается, строка остаётся.

### Чтение

- [ ] Список грузится одним запросом `GET /api/fillings`.
- [ ] `getFillingById()` реализован и корректно обрабатывает `404`.
- [ ] Есть состояния загрузки, пустого списка и ошибки с «Повторить».

### Безопасность и качество

- [ ] Не-админ не может выполнить мутацию прямой отправкой Server Action.
- [ ] На клиент не попадают токены/куки бэка.
- [ ] Обе модалки — через `src/components/ui/Modal.tsx`, без ручных слушателей Escape.
- [ ] `npm test`, `npm run lint`, `npm run build` проходят.
- [ ] Новых зависимостей нет (zod уже в `dependencies`).

---

## 11. Definition of Done

1. Админ видит раздел «Начинки» в боковом меню.
2. Админ может создавать, редактировать и удалять начинки через UI.
3. Все запросы идут через Server Actions/public server function с единой проверкой прав и Zod-валидацией.
4. Внутри приложения используется канонический DTO `Filling` (`id: string`, `pricePerKg`), API-поле `price` остаётся только на границе.
5. Ошибки бэкенда понятны пользователю и не раскрывают внутренние детали.
6. Список обновляется после мутаций без ручной перезагрузки.
7. Чек-лист приёмки пройден; тесты, линтер и сборка зелёные.

---

## 12. Следующий шаг после этой таски (не входит в неё)

Сейчас `src/domain/pricing.ts` хранит начинки статически (`cakeFillings` с `pricePerKg`) и `getFillingPricePerKg()` ищет только по этому массиву. Чтобы изменения справочника влияли на цену:

1. `calculateCakePrice()` принимает справочник `fillings: Filling[]` в качестве параметра (dependency injection), а не читает глобальный массив;
2. `getFillingPricePerKg()` ищет по переданному справочнику через уже существующий `normalizeOptionName()`, сохраняя алиасы «манго», «ягоды» и т.д.;
3. страница товара и заказ передают список, полученный через `listFillings()`;
4. обновляются тесты `src/domain/pricing.test.mts` (сейчас 6 тестов) — сигнатура функции изменится;
5. статический `cakeFillings` можно оставить только как fallback/фикстуру для тестов или удалить.

Это отдельная таска: она меняет расчёт цены и затрагивает оформление заказа, поэтому в CRUD-таске её делать не следует.
