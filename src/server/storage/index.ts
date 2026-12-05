import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "@/config/env";
import { db } from "@/server/db";

export interface StorageDriver {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

const SAFE_KEY = /^[a-zA-Z0-9/_-]+(\.[a-z0-9]+)?$/;

function assertSafeKey(key: string) {
  if (!SAFE_KEY.test(key) || key.includes("..")) throw new Error("Clé de stockage invalide");
}

export class LocalStorage implements StorageDriver {
  constructor(private readonly root: string) {}
  private resolve(key: string) {
    assertSafeKey(key);
    const full = path.resolve(this.root, key);
    if (!full.startsWith(path.resolve(this.root) + path.sep))
      throw new Error("Chemin hors stockage");
    return full;
  }
  async put(key: string, body: Buffer, _contentType?: string) {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body, { mode: 0o600 });
  }
  async get(key: string) {
    return readFile(this.resolve(key));
  }
  async delete(key: string) {
    await rm(this.resolve(key), { force: true });
  }
}

export class S3Storage implements StorageDriver {
  private readonly client: S3Client;
  constructor(private readonly bucket: string) {
    const e = env();
    this.client = new S3Client({
      region: e.S3_REGION,
      endpoint: e.S3_ENDPOINT,
      forcePathStyle: Boolean(e.S3_ENDPOINT),
      credentials:
        e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY
          ? { accessKeyId: e.S3_ACCESS_KEY_ID, secretAccessKey: e.S3_SECRET_ACCESS_KEY }
          : undefined,
    });
  }
  async put(key: string, body: Buffer, contentType: string) {
    assertSafeKey(key);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ServerSideEncryption: "AES256",
      }),
    );
  }
  async get(key: string) {
    assertSafeKey(key);
    const res = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return Buffer.from(await res.Body!.transformToByteArray());
  }
  async delete(key: string) {
    assertSafeKey(key);
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

/** Fichiers en base (bytea) : pour les hébergements sans disque persistant (Vercel, démo). */
export class DatabaseStorage implements StorageDriver {
  async put(key: string, body: Buffer, contentType: string) {
    assertSafeKey(key);
    const data = new Uint8Array(body);
    await db.storedFile.upsert({
      where: { key },
      create: { key, contentType, size: body.length, data },
      update: { contentType, size: body.length, data },
    });
  }
  async get(key: string) {
    assertSafeKey(key);
    const row = await db.storedFile.findUnique({ where: { key } });
    if (!row) throw new Error("Fichier introuvable");
    return Buffer.from(row.data);
  }
  async delete(key: string) {
    assertSafeKey(key);
    await db.storedFile.deleteMany({ where: { key } });
  }
}

let driver: StorageDriver | undefined;
export function storage(): StorageDriver {
  const e = env();
  driver ??=
    e.STORAGE_DRIVER === "s3"
      ? new S3Storage(e.S3_BUCKET!)
      : e.STORAGE_DRIVER === "database"
        ? new DatabaseStorage()
        : new LocalStorage(e.STORAGE_LOCAL_DIR);
  return driver;
}
