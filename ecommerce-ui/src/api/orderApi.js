import { request } from './http'

const BASE_URL = import.meta.env.VITE_ORDER_URL || import.meta.env.VITE_PRODUCT_URL

export const createOrder = (userId) =>
  request(BASE_URL, '/orders', {
    method: 'POST',
    body: { user_id: userId },
  }).then((res) => res.data)
