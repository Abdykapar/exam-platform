import { json, request, upload, type ImageRef, type Res, type SchoolRole, type User } from "@/lib/api";

// ---------- types ----------

export type PostStatus = "draft" | "pending" | "published" | "rejected";

type Person = Pick<User, "_id" | "firstName" | "lastName">;

/** A news post as its school's members see it. */
export interface Post {
  _id: string;
  title: string;
  slug: string;
  /** What the author wrote for lists; may be empty. */
  excerpt: string;
  /** What lists show: the excerpt, or the start of the text. */
  summary: string;
  contentHtml?: string;
  cover: ImageRef | null;
  status: PostStatus;
  reviewNote: string;
  author: Person | null;
  submittedAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  canEdit: boolean;
}

export interface PostInput {
  title?: string;
  contentHtml?: string;
  excerpt?: string;
  /** Upload id; null removes the cover. */
  cover?: string | null;
}

/** An uploaded image, with the id forms send back to attach it. */
export type UploadedImage = ImageRef & { upload: string };

export interface SchoolEvent {
  _id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  location: string;
  description: string;
  cover: (ImageRef & { upload?: string }) | null;
}

export interface EventInput {
  title: string;
  startsAt: string;
  endsAt?: string | null;
  allDay?: boolean;
  location?: string;
  description?: string;
  cover?: string | null;
}

export interface AlbumPhoto {
  _id: string;
  image: ImageRef;
  caption: string;
}

export interface AlbumSummary {
  _id: string;
  title: string;
  description: string;
  photoCount: number;
  cover: ImageRef | null;
  createdAt: string;
}

export interface Album {
  _id: string;
  title: string;
  description: string;
  photos: AlbumPhoto[];
  createdAt: string;
}

export interface StaffProfile {
  showOnSite: boolean;
  hiddenByOwner: boolean;
  position: string;
  subject: string;
  bio: string;
  photo: ImageRef | null;
  order: number;
}

export interface StaffProfileInput {
  showOnSite?: boolean;
  position?: string;
  subject?: string;
  bio?: string;
  photo?: string | null;
}

export interface StaffMember {
  _id: string;
  role: SchoolRole;
  user: Person;
  profile: StaffProfile;
}

/** What a school's public site shows. */
export interface PublicPost {
  _id: string;
  title: string;
  slug: string;
  summary: string;
  cover: ImageRef | null;
  publishedAt: string;
  author: Omit<Person, "_id"> | null;
  contentHtml?: string;
  updatedAt?: string;
}

export interface PublicStaff {
  _id: string;
  name: string;
  position: string;
  subject: string;
  bio: string;
  photo: ImageRef | null;
}

export interface SiteOverview {
  sections: { news: boolean; events: boolean; gallery: boolean; staff: boolean };
  latestPosts: PublicPost[];
  upcomingEvents: SchoolEvent[];
}

// ---------- calls ----------

const base = "/schools/me";

export const contentApi = {
  /** An image for a post, an event (owner) or a staff portrait. */
  uploadImage: (purpose: "post" | "event" | "staff", image: Blob, name = "image.jpg") => {
    const form = new FormData();
    form.append("file", image, name);
    return upload<Res<{ image: UploadedImage }>>(`${base}/uploads?purpose=${purpose}`, form);
  },

  posts: {
    list: (q: { scope?: "mine" | "all"; status?: PostStatus } = {}) => {
      const params = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]);
      return request<Res<{ posts: Post[]; pendingCount: number }>>(`${base}/posts?${params}`);
    },
    get: (id: string) => request<Res<{ post: Post }>>(`${base}/posts/${id}`),
    create: (body: PostInput & { title: string }) => request<Res<{ post: Post }>>(`${base}/posts`, json("POST", body)),
    update: (id: string, body: PostInput) => request<Res<{ post: Post }>>(`${base}/posts/${id}`, json("PATCH", body)),
    submit: (id: string) => request<Res<{ post: Post }>>(`${base}/posts/${id}/submit`, json("POST")),
    publish: (id: string) => request<Res<{ post: Post }>>(`${base}/posts/${id}/publish`, json("POST")),
    reject: (id: string, note: string) => request<Res<{ post: Post }>>(`${base}/posts/${id}/reject`, json("POST", { note })),
    unpublish: (id: string) => request<Res<{ post: Post }>>(`${base}/posts/${id}/unpublish`, json("POST")),
    remove: (id: string) => request<Res<object>>(`${base}/posts/${id}`, json("DELETE")),
  },

  events: {
    list: () => request<Res<{ upcoming: SchoolEvent[]; past: SchoolEvent[] }>>(`${base}/events`),
    create: (body: EventInput) => request<Res<{ event: SchoolEvent }>>(`${base}/events`, json("POST", body)),
    update: (id: string, body: EventInput) => request<Res<{ event: SchoolEvent }>>(`${base}/events/${id}`, json("PUT", body)),
    remove: (id: string) => request<Res<object>>(`${base}/events/${id}`, json("DELETE")),
  },

  albums: {
    list: () => request<Res<{ albums: AlbumSummary[] }>>(`${base}/albums`),
    get: (id: string) => request<Res<{ album: Album }>>(`${base}/albums/${id}`),
    create: (body: { title: string; description?: string }) =>
      request<Res<{ album: Album }>>(`${base}/albums`, json("POST", body)),
    update: (id: string, body: { title?: string; description?: string }) =>
      request<Res<{ album: Album }>>(`${base}/albums/${id}`, json("PATCH", body)),
    remove: (id: string) => request<Res<object>>(`${base}/albums/${id}`, json("DELETE")),
    addPhoto: (id: string, image: Blob, name: string) => {
      const form = new FormData();
      form.append("file", image, name);
      return upload<Res<{ photo: AlbumPhoto }>>(`${base}/albums/${id}/photos`, form);
    },
    setCaption: (id: string, photoId: string, caption: string) =>
      request<Res<{ photo: AlbumPhoto }>>(`${base}/albums/${id}/photos/${photoId}`, json("PATCH", { caption })),
    removePhoto: (id: string, photoId: string) =>
      request<Res<object>>(`${base}/albums/${id}/photos/${photoId}`, json("DELETE")),
    reorder: (id: string, photoIds: string[]) =>
      request<Res<{ album: Album }>>(`${base}/albums/${id}/order`, json("PUT", { photoIds })),
  },

  staff: {
    myProfile: () => request<Res<{ profile: StaffProfile | null }>>(`${base}/staff-profile`),
    updateMyProfile: (body: StaffProfileInput) =>
      request<Res<{ profile: StaffProfile }>>(`${base}/staff-profile`, json("PATCH", body)),
    list: () => request<Res<{ members: StaffMember[] }>>(`${base}/staff`),
    update: (memberId: string, body: { hidden?: boolean; order?: number }) =>
      request<Res<{ member: StaffMember }>>(`${base}/staff/${memberId}`, json("PATCH", body)),
  },
};
