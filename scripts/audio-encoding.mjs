import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

export function parseEncoding(probe) {
  const stream = probe.streams?.[0];
  const encoding = {
    codec: stream?.codec_name,
    bitRate: Number(stream?.bit_rate),
    sampleRate: Number(stream?.sample_rate),
    channels: Number(stream?.channels)
  };
  if (encoding.codec !== 'mp3' || ![encoding.bitRate, encoding.sampleRate, encoding.channels]
    .every(value => Number.isFinite(value) && value > 0)) {
    throw new Error('Missing or invalid MP3 encoding metadata');
  }
  return encoding;
}

export async function readAudioEncoding(file) {
  try {
    const { stdout } = await run('ffprobe', [
      '-v', 'error', '-select_streams', 'a:0',
      '-show_entries', 'stream=codec_name,sample_rate,channels,bit_rate',
      '-of', 'json', file
    ], { timeout: 10000 });
    return parseEncoding(JSON.parse(stdout));
  } catch (cause) {
    throw new Error(`Cannot read MP3 encoding for ${file}. Ensure ffprobe (from ffmpeg) is installed and the file is valid.`, { cause });
  }
}
