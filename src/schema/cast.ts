// Data contract for characters (cast.json). Shared by the browser engine and the Node validator.
import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "expected a #rrggbb colour");
export const HAIR_STYLES = ["sidePart", "bob", "long", "ponytail", "tufts", "bun", "curly", "spikyTop", "bald", "beanie", "rainHat", "messy", "afro", "pigtails", "mohawk", "braid", "buzz", "topknot", "fringeBob"] as const;

const torso = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plain"), color: hex }).strict(),
  z.object({ kind: z.literal("varsity"), color: hex, strip: hex, trim: hex.optional() }).strict(),
  z.object({ kind: z.literal("stripes"), color: hex, color2: hex, bands: z.number().int().min(2).max(12).optional() }).strict(),
  z.object({ kind: z.literal("plaid"), color: hex, color2: hex }).strict(),
  z.object({ kind: z.literal("coat"), color: hex, trim: hex }).strict(),
  z.object({ kind: z.literal("hoodie"), color: hex, trim: hex }).strict(), // pocket, drawstrings, ribbed hem
  z.object({ kind: z.literal("overalls"), color: hex, shirt: hex }).strict(), // color = denim, shirt = what is worn under it
  z.object({ kind: z.literal("graphic"), color: hex, emblem: z.enum(["star", "heart", "bolt", "smile", "skull"]), emblemColor: hex }).strict(),
  z.object({ kind: z.literal("jacket"), color: hex, shirt: hex, trim: hex }).strict(), // zip jacket over a tee
  z.object({ kind: z.literal("dress"), color: hex, trim: hex }).strict(), // fitted bodice with a waist band (add the skirt accessory)
]);
const acc = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("glasses"), color: hex.optional(), shape: z.enum(["round", "square"]).optional() }).strict(),
  z.object({ kind: z.literal("sunglasses"), color: hex.optional() }).strict(),
  z.object({ kind: z.literal("cap"), color: hex, brim: hex.optional() }).strict(), // pair with hair "bald" or "tufts"
  z.object({ kind: z.literal("headphones"), color: hex }).strict(),
  z.object({ kind: z.literal("backpack"), color: hex, strap: hex.optional() }).strict(),
  z.object({ kind: z.literal("scarf"), color: hex, color2: hex.optional() }).strict(),
  z.object({ kind: z.literal("cape"), color: hex, lining: hex.optional() }).strict(),
  z.object({ kind: z.literal("bowtie"), color: hex }).strict(),
  z.object({ kind: z.literal("tie"), color: hex }).strict(),
  z.object({ kind: z.literal("watch"), color: hex }).strict(),
  z.object({ kind: z.literal("crown"), color: hex }).strict(),
  z.object({ kind: z.literal("topHat"), color: hex, band: hex.optional() }).strict(),
  z.object({ kind: z.literal("skirt"), color: hex, color2: hex.optional() }).strict(),
]);

export const characterDef = z.object({
  skin: hex,
  hair: z.object({ style: z.enum(HAIR_STYLES), color: hex }).strict(),
  outfit: z.object({
    torso,
    sleeves: z.object({ color: hex, length: z.number().min(0).max(1).optional(), cuff: hex.optional() }).strict().optional(),
    legs: z.object({ detail: z.enum(["plain", "jeans", "cargo", "track", "slacks"]).optional(), color: hex, length: z.number().min(0).max(1).optional(), shoes: hex.optional() }).strict(),
  }).strict(),
  accessories: z.array(acc).max(6).optional(),
  /** what makes the face this person's: brows (colour), freckles, lashes, wrinkles 0..1, stubble (colour), mole, eyeColor, blush 0..1 */
  face: z.object({ brows: hex.optional(), freckles: z.boolean().optional(), lashes: z.boolean().optional(), wrinkles: z.number().min(0).max(1).optional(), stubble: hex.optional(), mole: z.boolean().optional(), eyeColor: hex.optional(), blush: z.number().min(0).max(1).optional() }).strict().optional(),
}).strict();

export const castFile = z.record(z.string().regex(/^[a-z][a-zA-Z0-9_]*$/), characterDef);
export type CharacterDef = z.infer<typeof characterDef>;
export type CastFile = z.infer<typeof castFile>;
