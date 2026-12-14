/** Minimal PCM WAV codec for offline rendering (pure, no Web Audio). */

export interface DecodedWav {
  sampleRate: number;
  /** One Float32Array per channel, values in −1…1. */
  channels: Float32Array[];
}

function fourcc(bytes: Uint8Array, at: number): string {
  return String.fromCharCode(bytes[at] ?? 0, bytes[at + 1] ?? 0, bytes[at + 2] ?? 0, bytes[at + 3] ?? 0);
}

export function decodeWav(bytes: Uint8Array): DecodedWav {
  if (fourcc(bytes, 0) !== "RIFF" || fourcc(bytes, 8) !== "WAVE") throw new Error("Not a RIFF/WAVE file.");
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let format = 0;
  let channelCount = 0;
  let sampleRate = 0;
  let bits = 0;
  let data: Uint8Array | null = null;
  let at = 12;
  while (at + 8 <= bytes.length) {
    const id = fourcc(bytes, at);
    const size = dv.getUint32(at + 4, true);
    const body = at + 8;
    if (id === "fmt ") {
      format = dv.getUint16(body, true);
      channelCount = dv.getUint16(body + 2, true);
      sampleRate = dv.getUint32(body + 4, true);
      bits = dv.getUint16(body + 14, true);
    } else if (id === "data") {
      data = bytes.subarray(body, Math.min(bytes.length, body + size));
    }
    at = body + size + (size % 2);
  }
  if (!data || !channelCount || !sampleRate) throw new Error("WAV is missing fmt or data chunk.");
  if (!((format === 1 && (bits === 16 || bits === 24)) || (format === 3 && bits === 32))) {
    throw new Error(`Unsupported WAV encoding (format ${format}, ${bits}-bit).`);
  }
  const width = bits / 8;
  const frames = Math.floor(data.length / (width * channelCount));
  const channels = Array.from({ length: channelCount }, () => new Float32Array(frames));
  const ddv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  for (let f = 0; f < frames; f++) {
    for (let c = 0; c < channelCount; c++) {
      const o = (f * channelCount + c) * width;
      let v: number;
      if (bits === 16) v = ddv.getInt16(o, true) / 32768;
      else if (bits === 24) {
        const raw = (data[o] ?? 0) | ((data[o + 1] ?? 0) << 8) | ((data[o + 2] ?? 0) << 16);
        v = ((raw << 8) >> 8) / 8388608;
      } else v = ddv.getFloat32(o, true);
      (channels[c] as Float32Array)[f] = v;
    }
  }
  return { sampleRate, channels };
}

/** Encodes 16-bit PCM WAV, interleaving the given channels. */
export function encodeWav(channels: Float32Array[], sampleRate: number): Uint8Array<ArrayBuffer> {
  const channelCount = channels.length;
  const frames = channels[0]?.length ?? 0;
  const dataBytes = frames * channelCount * 2;
  const out = new Uint8Array(44 + dataBytes);
  const dv = new DataView(out.buffer);
  const ascii = (at: number, text: string) => {
    for (let i = 0; i < text.length; i++) out[at + i] = text.charCodeAt(i);
  };
  ascii(0, "RIFF");
  dv.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, channelCount, true);
  dv.setUint32(24, sampleRate, true);
  dv.setUint32(28, sampleRate * channelCount * 2, true);
  dv.setUint16(32, channelCount * 2, true);
  dv.setUint16(34, 16, true);
  ascii(36, "data");
  dv.setUint32(40, dataBytes, true);
  let o = 44;
  for (let f = 0; f < frames; f++) {
    for (let c = 0; c < channelCount; c++) {
      const v = Math.max(-1, Math.min(1, channels[c]?.[f] ?? 0));
      dv.setInt16(o, Math.round(v < 0 ? v * 32768 : v * 32767), true);
      o += 2;
    }
  }
  return out;
}
