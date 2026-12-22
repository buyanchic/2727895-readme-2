export interface User {
  id: string;
  email: string;
  name: string;
  avatarId?: string;
  passwordHash: string;
  createdAt: string;
}
export type PublicUser = Omit<User, 'passwordHash'>;
export interface Subscription {
  followerId: string;
  authorId: string;
}
export type PostType = 'video' | 'text' | 'quote' | 'photo' | 'link';
export type PostStatus = 'published' | 'draft';
export interface Post {
  id: string;
  authorId: string;
  type: PostType;
  status: PostStatus;
  title?: string;
  announcement?: string;
  text?: string;
  quote?: string;
  quoteAuthor?: string;
  url?: string;
  fileId?: string;
  description?: string;
  tags: string[];
  createdAt: string;
  publishedAt: string;
  originalPostId?: string;
  originalAuthorId?: string;
}
export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: string;
}
export interface Like {
  postId: string;
  userId: string;
}
export interface FileInfo {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
}
