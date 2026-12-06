// Menyimpan token login agar sesi tetap ada setelah halaman dimuat ulang.
const KEY = 'token'

export const tokenStore = {
  get: () => localStorage.getItem(KEY),
  set: (token) => localStorage.setItem(KEY, token),
  clear: () => localStorage.removeItem(KEY),
}
