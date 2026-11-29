export interface PostImage {
  id: number;
  storageKey: string;
  originalName: string;
  contentType: string;
  size: string;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  isPublished: boolean;
  content?: string | null;
  images?: PostImage[];
  createdAt: string;
  updatedAt: string;
}
