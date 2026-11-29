import { request } from './http'

const BASE_URL = import.meta.env.VITE_ORDER_URL || 'http://localhost:3003'

export const createOrder = (userId) =>
  request(BASE_URL, '/orders', {
    method: 'POST',
    body: { user_id: userId },
  }).then((res) => res.data)
