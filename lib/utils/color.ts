export interface HSVA {
    h: number // 0-360
    s: number // 0-100
    v: number // 0-100
    a: number // 0-1
}

export interface RGBA {
    r: number // 0-255
    g: number // 0-255
    b: number // 0-255
    a: number // 0-1
}

export function hexToRgba(hex: string): RGBA {
    let c = hex.substring(1).split('')
    if (c.length === 3) {
        c = [c[0], c[0], c[1], c[1], c[2], c[2]]
    }
    const cStr = '0x' + c.join('')
    const int = parseInt(cStr, 16)
    return {
        r: (int >> 16) & 255,
        g: (int >> 8) & 255,
        b: int & 255,
        a: 1
    }
}

export function rgbaToHex(rgba: RGBA): string {
    const r = Math.round(rgba.r).toString(16).padStart(2, '0')
    const g = Math.round(rgba.g).toString(16).padStart(2, '0')
    const b = Math.round(rgba.b).toString(16).padStart(2, '0')
    return `#${r}${g}${b}`
}

export function hsvaToRgba(hsva: HSVA): RGBA {
    const h = hsva.h / 360
    const s = hsva.s / 100
    const v = hsva.v / 100
    const a = hsva.a

    let r = 0, g = 0, b = 0

    const i = Math.floor(h * 6)
    const f = h * 6 - i
    const p = v * (1 - s)
    const q = v * (1 - f * s)
    const t = v * (1 - (1 - f) * s)

    switch (i % 6) {
        case 0: r = v; g = t; b = p; break
        case 1: r = q; g = v; b = p; break
        case 2: r = p; g = v; b = t; break
        case 3: r = p; g = q; b = v; break
        case 4: r = t; g = p; b = v; break
        case 5: r = v; g = p; b = q; break
    }

    return {
        r: Math.round(r * 255),
        g: Math.round(g * 255),
        b: Math.round(b * 255),
        a
    }
}

export function rgbaToHsva(rgba: RGBA): HSVA {
    const r = rgba.r / 255
    const g = rgba.g / 255
    const b = rgba.b / 255
    const a = rgba.a

    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const d = max - min

    let h = 0
    const s = max === 0 ? 0 : d / max
    const v = max

    if (max !== min) {
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break
            case g: h = (b - r) / d + 2; break
            case b: h = (r - g) / d + 4; break
        }
        h /= 6
    }

    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        v: Math.round(v * 100),
        a
    }
}

export function hexToHsva(hex: string): HSVA {
    return rgbaToHsva(hexToRgba(hex))
}

export function hsvaToHex(hsva: HSVA): string {
    return rgbaToHex(hsvaToRgba(hsva))
}
