export type Page = 'village' | 'gift' | 'profile' | 'admin'
export type EventStatus = 'preparation' | 'drawn' | 'closed'
export interface SantaEvent {
  id: string
  title: string
  year: number
  budget: number
  date: string
  location: string
  note: string
  status: EventStatus
  drawnAt?: string
}
export interface Member {
  id: string
  eventId: string
  name: string
  nickname: string
  avatar: number
  confirmed: boolean
  hasAccount?: boolean
}
export interface WishItem {
  id: string
  title: string
  url: string
}
export interface Wishlist {
  likes: string
  avoid: string
  items: WishItem[]
}
export interface Exclusion {
  giverId: string
  receiverId: string
}
export interface Snapshot {
  inviteCode?: string | null
  events: SantaEvent[]
  event: SantaEvent | null
  members: Member[]
  me: Member | null
  wishlist: Wishlist
  recipient: Member | null
  recipientWishlist: Wishlist | null
  isOrganizer: boolean
  exclusions: Exclusion[]
}
export const emptyWishlist = (): Wishlist => ({ likes: '', avoid: '', items: [] })
export const emptySnapshot = (): Snapshot => ({
  events: [],
  event: null,
  members: [],
  me: null,
  wishlist: emptyWishlist(),
  recipient: null,
  recipientWishlist: null,
  isOrganizer: false,
  exclusions: [],
})
export type Action =
  | 'create_event'
  | 'update_event'
  | 'add_member'
  | 'remove_member'
  | 'update_profile'
  | 'confirm'
  | 'save_wishlist'
  | 'add_exclusion'
  | 'remove_exclusion'
  | 'draw'
  | 'close_event'
  | 'mint_invite'
  | 'redeem_invite'
  | 'join_event'
  | 'rotate_code'
  | 'delete_event'
