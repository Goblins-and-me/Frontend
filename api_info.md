[27.11.2026 22:24] Belk: 1. Создать начинку (админ)
Метод: POST
Путь: /api/admin/fillings
Тело запроса (CreateFillingRequest):
json
{
  "name": "Шоколадная",
  "description": "Классическая шоколадная начинка",
  "price": 150.00
}
Ответ (201 Created, CreateFillingResponse):
json
{
  "status": "CREATED",
  "filling": {
    "id": 1,
    "name": "Шоколадная",
    "description": "Классическая шоколадная начинка",
    "price": 150.00
  }
}
2. Обновить начинку (админ)
Метод: PUT
Путь: /api/admin/fillings/{id}
Пример: /api/admin/fillings/1
Тело запроса (UpdateFillingRequest):
json
{
  "name": "Шоколадная премиум",
  "description": "Обновлённое описание начинки",
  "price": 180.00
}
Ответ (200 OK, ActionMessageResponse):
json
{
  "message": "Filling updated successfully"
}
3. Удалить начинку (админ)
Метод: DELETE
Путь: /api/admin/fillings/{id}
Пример: /api/admin/fillings/1
Тело запроса: отсутствует.

Ответ (200 OK, ActionMessageResponse):
json
{
  "message": "Filling deleted successfully"
}
4. Получить список всех начинок
Метод: GET
Путь: /api/fillings
Тело запроса: отсутствует.

Ответ (200 OK, FillingListResponse):
json
{
  "fillings": [
    {
      "id": 1,
      "name": "Шоколадная",
      "description": "Классическая шоколадная начинка",
      "price": 150.00
    },
    {
      "id": 2,
      "name": "Ванильная",
      "description": "Нежная ванильная начинка",
      "price": 120.00
    }
  ]
}
5. Получить начинку по ID
Метод: GET
Путь: /api/fillings/{id}
Пример: /api/fillings/1
Тело запроса: отсутствует.

Ответ (200 OK, FillingResponse):
json
{
  "id": 1,
  "name": "Шоколадная",
  "description": "Классическая шоколадная начинка",
  "price": 150.00
}
[27.11.2026 22:26] Belk: 6. Создать украшение (админ)
Метод: POST
Путь: /api/admin/decorations
Тело запроса (CreateDecorationRequest):
json
{
  "name": "Посыпка радужная",
  "description": "Разноцветная кондитерская посыпка",
  "price": 80.00
}
Ответ (201 Created, CreateDecorationResponse):
json
{
  "status": "CREATED",
  "decoration": {
    "id": 1,
    "name": "Посыпка радужная",
    "description": "Разноцветная кондитерская посыпка",
    "price": 80.00
  }
}
7. Обновить украшение (админ)
Метод: PUT
Путь: /api/admin/decorations/{id}
Пример: /api/admin/decorations/1
Тело запроса (UpdateDecorationRequest):
json
{
  "name": "Посыпка радужная XL",
  "description": "Обновлённое описание украшения",
  "price": 95.00
}
Ответ (200 OK, ActionMessageResponse):
json
{
  "message": "Decoration updated successfully"
}
8. Удалить украшение (админ)
Метод: DELETE
Путь: /api/admin/decorations/{id}
Пример: /api/admin/decorations/1
Тело запроса: отсутствует.

Ответ (200 OK, ActionMessageResponse):
json
{
  "message": "Decoration deleted successfully"
}
9. Получить список всех украшений
Метод: GET
Путь: /api/decorations
Тело запроса: отсутствует.

Ответ (200 OK, DecorationListResponse):
json
{
  "decorations": [
    {
      "id": 1,
      "name": "Посыпка радужная",
      "description": "Разноцветная кондитерская посыпка",
      "price": 80.00
    },
    {
      "id": 2,
      "name": "Шоколадные стружки",
      "description": "Тёмные шоколадные стружки",
      "price": 110.00
    }
  ]
}
10. Получить украшение по ID
Метод: GET
Путь: /api/decorations/{id}
Пример: /api/decorations/1
Тело запроса: отсутствует.

Ответ (200 OK, DecorationResponse):
json
{
  "id": 1,
  "name": "Посыпка радужная",
  "description": "Разноцветная кондитерская посыпка",
  "price": 80.00
}
[27.11.2026 22:28] Belk: API Documentation — Products
markdown
# API Documentation — SweetStory Catalog
# Products (Торты / Продукты)

---

## 1. Создать продукт (админ)

**Метод:** `POST`
**Путь:** `/api/admin/products`
**Тело запроса** (`CreateProductRequest`):

```json
{
  "name": "Торт «Шоколадный рай»",
  "images": [
    "https://cdn.sweetstory.com/products/choco-paradise-1.jpg",
    "https://cdn.sweetstory.com/products/choco-paradise-2.jpg"
  ],
  "description": "Насыщенный шоколадный торт с нежной начинкой",
  "filling_ids": [1, 2],
  "decoration_ids": [1, 3],
  "minWeight": 1.0,
  "maxWeight": 5.0,
  "cake_price": 2500.00
}
Ответ (201 Created, CreateProductResponse):
json
{
  "status": "CREATED",
  "product": {
    "id": 1,
    "name": "Торт «Шоколадный рай»",
    "images": [
      "https://cdn.sweetstory.com/products/choco-paradise-1.jpg",
      "https://cdn.sweetstory.com/products/choco-paradise-2.jpg"
    ],
    "description": "Насыщенный шоколадный торт с нежной начинкой",
    "available_fillings": [
      { "id": 1, "name": "Шоколадная", "description": "Классическая", "price": 150.00 },
      { "id": 2, "name": "Ванильная", "description": "Нежная", "price": 120.00 }
    ],
    "available_decors": [
      { "id": 1, "name": "Посыпка радужная", "description": "Разноцветная", "price": 80.00 },
      { "id": 3, "name": "Ягоды", "description": "Свежие ягоды", "price": 200.00 }
    ],
    "minWeight": 1.0,
    "maxWeight": 5.0,
    "cake_price": 2500.00
  }
}
2. Обновить продукт (админ)
Метод: PUT
Путь: /api/admin/products/{id}
Пример: /api/admin/products/1
Тело запроса (UpdateProductRequest):
json
{
  "name": "Торт «Шоколадный рай PREMIUM»",
  "images": [
    "https://cdn.sweetstory.com/products/choco-paradise-premium-1.jpg"
  ],
  "description": "Обновлённое описание торта",
  "filling_ids": [1, 2, 3],
  "decoration_ids": [1, 3],
  "minWeight": 1.5,
  "maxWeight": 6.0,
  "cake_price": 3200.00
}
Ответ (200 OK, ActionMessageResponse):
json
{
  "message": "Product updated successfully"
}
3. Удалить продукт (админ)
Метод: DELETE
Путь: /api/admin/products/{id}
Пример: /api/admin/products/1
Тело запроса: отсутствует.

Ответ (200 OK, ActionMessageResponse):
json
{
  "message": "Product deleted successfully"
}
4. Получить список всех продуктов
Метод: GET
Путь: /api/products
Тело запроса: отсутствует.

Ответ (200 OK, ProductListResponse):
json
{
  "items": [
    {
      "id": 1,
      "name": "Торт «Шоколадный рай»",
      "image_url": "https://cdn.sweetstory.com/products/choco-paradise-1.jpg",
      "description": "Насыщенный шоколадный торт",
      "cake_price": 2500.00
    },
    {
      "id": 2,
      "name": "Торт «Ванильный сон»",
      "image_url": "https://cdn.sweetstory.com/products/vanilla-dream-1.jpg",
      "description": "Нежный ванильный торт",
      "cake_price": 2200.00
    }
  ]
}
5. Получить продукт по ID
Метод: GET
Путь: /api/products/{id}
Пример: /api/products/1
Тело запроса: отсутствует.

Ответ (200 OK, ProductDetailResponse):
json
{
  "id": 1,
  "name": "Торт «Шоколадный рай»",
  "images": [
    "https://cdn.sweetstory.com/products/choco-paradise-1.jpg",
    "https://cdn.sweetstory.com/products/choco-paradise-2.jpg"
  ],
  "description": "Насыщенный шоколадный торт с нежной начинкой",
  "available_fillings": [
    { "id": 1, "name": "Шоколадная", "description": "Классическая", "price": 150.00 },
    { "id": 2, "name": "Ванильная", "description": "Нежная", "price": 120.00 }
  ],
  "available_decors": [
    { "id": 1, "name": "Посыпка радужная", "description": "Разноцветная", "price": 80.00 },
    { "id": 3, "name": "Ягоды", "description": "Свежие ягоды", "price": 200.00 }
  ],
  "minWeight": 1.0,
  "maxWeight": 5.0,
  "cake_price": 2500.00
}
[27.11.2026 22:29] Belk: API Documentation — Orders
markdown
# API Documentation — SweetStory Catalog
# Orders (Заказы)

---

## 1. Создать заказ (клиент)

**Метод:** `POST`
**Путь:** `/api/orders`
**Тело запроса** (`CreateOrderRequest`):

```json
{
  "delivery_date": "2025-12-25",
  "product_id": 1,
  "filling_id": 2,
  "decoration_id": 3,
  "weight": 2.5
}
Ответ (201 Created, CreateOrderResponse):
json
{
  "status": "success",
  "message": "order successfully created",
  "order": {
    "id": 101,
    "delivery_date": "2025-12-25",
    "product_name": "Торт «Шоколадный рай»",
    "filling": "Ванильная",
    "decor": "Посыпка радужная",
    "weight": 2.5,
    "order_price": 3875.00,
    "order_status": "NEW"
  }
}
2. Получить мои заказы (клиент)
Метод: GET
Путь: /api/orders/my
Тело запроса: отсутствует.

Ответ (200 OK, MyOrderResponse):
json
{
  "orders": [
    {
      "id": 101,
      "delivery_date": "2025-12-25",
      "product": {
        "id": 1,
        "name": "Торт «Шоколадный рай»",
        "image_url": "https://cdn.sweetstory.com/products/choco-paradise-1.jpg"
      },
      "filling": "Ванильная",
      "decor": "Посыпка радужная",
      "weight": 2.5,
      "order_price": 3875.00,
      "order_status": "NEW"
    }
  ]
}
3. Получить все заказы (админ)
Метод: GET
Путь: /api/admin/orders
Query‑параметры:
- group_by (optional) — если date, возвращается группировка по дате (GroupedOrdersResponse), иначе — плоский список (AdminOrderResponse).
Примеры:
- /api/admin/orders
- /api/admin/orders?group_by=date
Ответ без группировки (200 OK, AdminOrderResponse):
json
{
  "orders": [
    {
      "id": 101,
      "delivery_date": "2025-12-25",
      "order_status": "NEW",
      "customer": {
        "name": "Иван Иванов",
        "phone": "+7 999 123-45-67",
        "email": "ivan@example.com"
      },
      "product_name": "Торт «Шоколадный рай»",
      "filling": "Ванильная",
      "decor": "Посыпка радужная",
      "weight": 2.5,
      "order_price": 3875.00
    }
  ]
}
Ответ с группировкой по дате (200 OK, GroupedOrdersResponse):
json
{
  "grouped_orders": {
    "2025-12-25": [
      {
        "id": 101,
        "order_status": "NEW",
        "customer_name": "Иван Иванов",
        "customer_phone": "+7 999 123-45-67",
        "product_name": "Торт «Шоколадный рай»",
        "filling": "Ванильная",
        "decor": "Посыпка радужная",
        "weight": 2.5,
        "order_price": 3875.00
      }
    ],
    "2025-12-26": [
      {
        "id": 102,
        "order_status": "IN_PROGRESS",
        "customer_name": "Мария Петрова",
        "customer_phone": "+7 999 765-43-21",
        "product_name": "Торт «Ванильный сон»",
        "filling": "Шоколадная",
        "decor": "Ягоды",
        "weight": 1.5,
        "order_price": 2450.00
      }
    ]
  }
}
4. Обновить статус заказа (админ)
Метод: PATCH
Путь: /api/admin/orders/{id}/status
Пример: /api/admin/orders/101/status
Тело запроса (UpdateOrderStatusRequest):
json
{
  "order_status": "IN_PROGRESS"
}
Ответ (200 OK, UpdateOrderStatusResponse):
json
{
  "status": "success",
  "order_id": 101,
  "new_status": "IN_PROGRESS"
}
5. Удалить заказ (админ)
Метод: DELETE
Путь: /api/admin/orders/{id}
Пример: /api/admin/orders/101
Тело запроса: отсутствует.

Ответ (200 OK, ActionMessageResponse):
json
{
  "message": "Order deleted successfully"
}
Сводная таблица — Orders
#МетодПутьНазначениеТело запроса1POST/api/ordersСоздать заказ (клиент)CreateOrderRequest2GET/api/orders/myМои заказы (клиент)—3GET/api/admin/ordersВсе заказы (админ)—3aGET/api/admin/orders?group_by=dateЗаказы, сгруппированные по дате—4PATCH/api/admin/orders/{id}/statusОбновить статус заказаUpdateOrderStatusRequest5DELETE/api/admin/orders/{id}Удалить заказ—