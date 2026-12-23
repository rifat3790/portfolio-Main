import mongoose, { type Model } from 'mongoose';
import Project from '@/models/Project';
import Skill from '@/models/Skill';
import Testimonial from '@/models/Testimonial';
import Blog from '@/models/Blog';
import Service from '@/models/Service';
import Experience from '@/models/Experience';
import { UserError } from './api';
import dbConnect from './db';
import { MEDIA_FIELDS, externalizeMedia, restoreMedia, type MediaCollection } from './media';
import { slugify } from './site';

type Doc = Record<string, unknown>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- one map for six differently typed models
const MODELS: Record<string, Model<any>> = {
  projects: Project, skills: Skill, testimonials: Testimonial, blogs: Blog, services: Service, experiences: Experience,
};

export function modelFor(resource: string) {
  if (!Object.hasOwn(MODELS, resource)) throw new UserError('Unknown content type.', 404);
  return MODELS[resource];
}

export const isResource = (name: string) => Object.hasOwn(MODELS, name);

export function checkId(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new UserError('This item does not exist.', 404);
}

export const toClient = (resource: string, doc: Doc) =>
  resource in MEDIA_FIELDS ? externalizeMedia(resource as MediaCollection, doc) : doc;

export async function listContent(resource: string) {
  await dbConnect();
  const docs = await modelFor(resource).find({}).sort({ order: 1, createdAt: -1 }).lean();
  return docs.map((doc) => toClient(resource, doc as Doc));
}

/** Cleans submitted form data. `stored` is the current document when editing. */
export async function toStorage(resource: string, input: Doc, stored?: Doc): Promise<Doc> {
  const { _id, __v, createdAt, updatedAt, ...rest } = input;
  void _id; void __v; void createdAt; void updatedAt;
  const data = resource in MEDIA_FIELDS ? restoreMedia(resource as MediaCollection, rest, stored ?? {}) : rest;

  if (resource === 'blogs' && ('slug' in data || 'title' in data || !stored)) {
    const slug = slugify(String(data.slug || stored?.slug || data.title || ''));
    if (!slug) throw new UserError('Add a title or a web address for this article.');
    if (await Blog.exists({ slug, _id: { $ne: stored?._id } })) {
      throw new UserError('Another article already uses this web address. Choose a different one.');
    }
    data.slug = slug;
  }
  return data;
}
