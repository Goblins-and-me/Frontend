export type KnownOrderStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'cancelled';
// `string & {}` сохраняет автодополнение для известных статусов,
// но не ломает разбор ответа бэкенда с новым статусом.
export type UserOrderStatus = KnownOrderStatus | (string & {});

export type UserOrder = {
  id: string;
  title: string;
  image: string;
  // placedAt: string;
  readyAt: string;
  order_price: number;
  status: UserOrderStatus;
};

export type AdminOrder = UserOrder & {
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  filling: string;
  decor: string;
  weight: string;
};

export interface OrderProduct {
  id: string;
  name: string;
  image_url: string;
}

export type OrderStatus = UserOrderStatus;

export type ServerResponseOrder = {
  id: string;
  delivery_date: string;
  product: OrderProduct;
  filling: string;
  decor: string;
  weight: string;
  order_price: string | number;
  order_status: OrderStatus;
}

export interface OrdersApiResponse {
  orders: ServerResponseOrder[];
}

export interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
}

export interface OrderAdminResponse {
  id: string;
  delivery_date: string;
  product_name: string;
  custormer: CustomerInfo;
  filling: string;
  decor: string;
  weight: string;
  order_price: string | number;
  order_status: OrderStatus;
} 

export interface OrdersAdminResponse {
  orders: OrderAdminResponse[];
}

export interface AdminCalendarOrder {
  id: string;
  order_status: string;
  customer_name: string;
  customer_phone: string;
  product_name: string;
  filling: string;
  decor: string;
  weight: string;
  order_price: string;
}

export type AdminOrdersByDate = Record<string, AdminCalendarOrder[]>;

export interface GroupedAdminOrdersApiResponse {
  grouped_orders: AdminOrdersByDate;
}

export type OrderStatusUpdateResponse = {
  status: string,
  order_id: string,
  new_status: string
}
