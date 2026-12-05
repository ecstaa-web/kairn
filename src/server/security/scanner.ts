import "server-only";
import { connect } from "node:net";
import { env } from "@/config/env";
import { logger } from "@/server/logger";

export type ScanVerdict = {
  status: "CLEAN" | "INFECTED" | "ERROR";
  engine: string;
  signature?: string;
};

export interface MalwareScanner {
  scan(buf: Buffer): Promise<ScanVerdict>;
}

/** Fichier de test antivirus standard : détecté partout, sans danger. */
const EICAR = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

/** Analyse minimale toujours active : signature EICAR. Ne remplace pas un antivirus. */
export class SignatureScanner implements MalwareScanner {
  async scan(buf: Buffer): Promise<ScanVerdict> {
    return buf.includes(EICAR)
      ? { status: "INFECTED", engine: "signature", signature: "EICAR-Test-File" }
      : { status: "CLEAN", engine: "signature" };
  }
}

/** ClamAV via clamd (protocole INSTREAM), activé si CLAMAV_HOST=hôte:port. */
export class ClamAvScanner implements MalwareScanner {
  constructor(
    private readonly host: string,
    private readonly port: number,
    private readonly timeoutMs = 30_000,
  ) {}
  scan(buf: Buffer): Promise<ScanVerdict> {
    return new Promise((resolve) => {
      const socket = connect(this.port, this.host);
      let reply = "";
      const done = (v: ScanVerdict) => {
        socket.destroy();
        resolve(v);
      };
      socket.setTimeout(this.timeoutMs, () =>
        done({ status: "ERROR", engine: "clamav", signature: "timeout" }),
      );
      socket.on("error", (err) => {
        logger.error({ err: err.message }, "clamav unreachable");
        done({ status: "ERROR", engine: "clamav" });
      });
      socket.on("data", (d) => (reply += d.toString()));
      socket.on("end", () => {
        if (/OK\0?$/.test(reply.trim())) done({ status: "CLEAN", engine: "clamav" });
        else if (/FOUND/.test(reply))
          done({
            status: "INFECTED",
            engine: "clamav",
            signature: reply.replace(/^stream: /, "").replace(/ FOUND.*$/s, ""),
          });
        else done({ status: "ERROR", engine: "clamav", signature: reply.slice(0, 120) });
      });
      socket.on("connect", () => {
        socket.write("zINSTREAM\0");
        for (let i = 0; i < buf.length; i += 64 * 1024) {
          const chunk = buf.subarray(i, i + 64 * 1024);
          const size = Buffer.alloc(4);
          size.writeUInt32BE(chunk.length);
          socket.write(size);
          socket.write(chunk);
        }
        socket.write(Buffer.alloc(4));
      });
    });
  }
}

/** Signature d'abord (rapide), puis ClamAV s'il est configuré. */
export function scanner(): MalwareScanner {
  const sig = new SignatureScanner();
  const host = env().CLAMAV_HOST;
  if (!host) return sig;
  const [h, p] = host.split(":");
  const clam = new ClamAvScanner(h!, Number(p ?? 3310));
  return {
    async scan(buf) {
      const first = await sig.scan(buf);
      return first.status === "INFECTED" ? first : clam.scan(buf);
    },
  };
}
