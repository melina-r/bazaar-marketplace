/**
 * Archivo en memoria que el gateway reenvía como parte del multipart (p. ej. campo `images`).
 * Estructuralmente coincide con lo que entrega Multer (`memoryStorage`) sin usar el namespace
 * `Express.Multer`, que con `@types/express` v5 no siempre está fusionado con `@types/multer`.
 */
export type ProductMultipartImageFile = Readonly<{
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}>;
