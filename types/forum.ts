export interface ForumSection {
  fid: string
  name: string
  description?: string
  todayPosts?: string
}

export interface ThreadSummary {
  tid: string
  title: string
  url?: string
  author: string
  replies: string
  views?: string
  lastPostTime?: string
}

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "quote"; text: string }
  | { type: "code"; text: string }
  | { type: "image"; url: string; alt?: string }
  | { type: "link"; text: string; url: string }

export interface PostItem {
  pid: string
  author: string
  floor: string
  time: string
  blocks: ContentBlock[]
}

export interface ThreadDetail {
  tid: string
  title: string
  posts: PostItem[]
  hasNextPage: boolean
}
