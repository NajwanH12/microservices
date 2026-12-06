import { request } from './http'

const BASE_URL = import.meta.env.VITE_PRODUCT_URL

export const login = (username, password) =>
  request(BASE_URL, '/auth/login', {
    method: 'POST',
    body: { username, password },
    auth: false,
  })

export const getProfile = () => request(BASE_URL, '/auth/me')
