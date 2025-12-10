import type {
  user,
  session,
  account,
  verification,
  posts,
  brandConfig,
  CardVariant,
  TextVariation,
  ImageVariation,
  MediaConfig,
  ImageMedia,
  TextCardMedia,
  TextCardContent,
} from "./schema";

export type User = typeof user.$inferSelect;
export type Session = typeof session.$inferSelect;
export type Account = typeof account.$inferSelect;
export type Verification = typeof verification.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type BrandConfig = typeof brandConfig.$inferSelect;

export type {
  CardVariant,
  TextVariation,
  ImageVariation,
  MediaConfig,
  ImageMedia,
  TextCardMedia,
  TextCardContent,
};
