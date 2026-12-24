import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanImage } from './clean-image'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function stubBrowser(width: number, height: number, blob: Blob | null) {
  const drawImage = vi.fn()
  vi.stubGlobal('createImageBitmap', async () => ({ width, height, close: () => {} }))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(blob))
  return drawImage
}
const photo = new File(['GPS 51.5'], 'IMG_1234.jpg', { type: 'image/jpeg' })

describe('cleanImage', () => {
  it('replaces the photo and its name, and shrinks very large ones', async () => {
    const draw = stubBrowser(5120, 2560, new Blob(['redrawn'], { type: 'image/jpeg' }))
    const result = await cleanImage(photo)
    expect(await result.text()).toBe('redrawn')
    expect(result.name).toBe('image')
    expect(draw).toHaveBeenCalledWith(expect.anything(), 0, 0, 2560, 1280)
  })
  it('never falls back to the original', async () => {
    stubBrowser(10, 10, null)
    await expect(cleanImage(photo)).rejects.toThrow(/prepared/)
  })
  it('leaves GIFs alone, so they keep moving', async () => {
    const gif = new File(['x'], 'a.gif', { type: 'image/gif' })
    expect(await cleanImage(gif)).toBe(gif)
  })
  it('explains when the file is not really an image', async () => {
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('decode')))
    await expect(cleanImage(photo)).rejects.toThrow(/can't be read/)
  })
})
