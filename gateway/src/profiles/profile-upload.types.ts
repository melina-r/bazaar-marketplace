/**
 * Archivo en memoria que entrega Multer con `memoryStorage` (campo `file` del multipart).
 * Evita `Express.Multer.File`, que con `@types/express` v5 no siempre está fusionado con multer.
 */
export type ProfileMultipartUploadedFile = Readonly<{
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}>;
