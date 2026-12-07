export type Role = 'buyer' | 'seller' | 'scrow'

export const ROLES: { id: Role; label: string }[] = [
  { id: 'buyer', label: 'Buyer' },
  { id: 'seller', label: 'Seller' },
  { id: 'scrow', label: 'SCrow desk' },
]
