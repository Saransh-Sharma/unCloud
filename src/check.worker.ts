import { export_to_video, RawAudio, RawImage } from '@huggingface/diffusers'
// Exercise the same export path as a generation with small, in-memory codec test buffers.
// These buffers are never displayed, saved or added to a project.
self.onmessage = async () => {
  const results: Record<string, string> = {}
  try {
    results['Worker WebGPU'] = (await navigator.gpu?.requestAdapter()) ? 'Available' : 'Unavailable'
  } catch {
    results['Worker WebGPU'] = 'Blocked'
  }
  try {
    const img = new RawImage(new Uint8Array(256 * 256 * 3), 256, 256, 3)
    const video = await export_to_video([img, img, img, img], undefined, 16)
    const header = new TextDecoder().decode(await video.slice(4, 8).arrayBuffer())
    results['MP4 export'] = header === 'ftyp' ? 'Verified' : 'Invalid container'
  } catch (e) {
    results['MP4 export'] = e instanceof Error ? e.message.slice(0, 100) : 'Unavailable'
  }
  try {
    const wav = new RawAudio(new Float32Array(4800), 48000, 1).toBlob()
    const header = new TextDecoder().decode(await wav.slice(0, 12).arrayBuffer())
    results['WAV export'] =
      header.startsWith('RIFF') && header.endsWith('WAVE') ? 'Verified' : 'Invalid container'
  } catch {
    results['WAV export'] = 'Unavailable'
  }
  self.postMessage(results)
}
