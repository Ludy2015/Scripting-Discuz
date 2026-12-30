export interface ForumCategory {
  id: string
  fid?: string
  name: string
  url: string
  icon?: string
  group?: string
}

export interface ThreadSummary {
  tid: string
  title: string
  url: string
  author: string
  time: string
  coverUrl?: string
  duration?: string
}

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "quote"; text: string }
  | { type: "code"; text: string }
  | { type: "image"; url: string; alt?: string }
  | { type: "link"; text: string; url: string }
  | { type: "magnet"; url: string }

export interface FavoriteThread {
  tid: string
  title: string
  url: string
  author: string
  time: string
  isVideo?: boolean
  isImageGallery?: boolean
  savedAt: number
}

export interface ThreadMainPost {
  tid: string
  title: string
  author: string
  time: string
  videoUrl?: string
  blocks: ContentBlock[]
}
