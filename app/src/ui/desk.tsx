import { type Pt, ink } from './ink'

const line = (p: Pt[], s: number, w = 0.8) => <path d={ink(p, s, w)} />
const leaf = (x: number, y: number, a: number, k = 1) => <path key={`${x}${y}`} d="M0 0C5 -9 16 -9 21 0C15 7 5 7 0 0Z" transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`} fill="#9fdcb4" />

/** Pervazul cu fereastră, cană, cărți și o plantă. */
export function Desk() {
  return (
    <svg className="desk" viewBox="0 0 380 190" aria-hidden="true">
      <g fill="none" stroke="var(--ink)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M150 -4H330V112H150Z" fill="var(--sky)" stroke="none" />
        <path d="M150 92L186 58L210 78L244 42L282 80L304 62L330 86V112H150Z" fill="var(--me)" stroke="#8fb4e6" />
        <path d="M196 26C190 26 190 17 199 18C202 9 216 10 217 18C226 16 228 26 220 26Z" fill="var(--card)" stroke="#8fb4e6" />
        {line([[136, -6], [136, 126]], 2)}{line([[150, -6], [150, 112], [330, 112], [330, -6]], 3)}{line([[344, -6], [344, 126], [136, 126]], 4)}{line([[240, -6], [240, 112]], 5)}
        {line([[6, 172], [372, 170]], 6, 1.2)}
        <path d="M52 124H94V158C94 168 88 171 80 171H66C57 171 52 167 52 158Z" fill="var(--card)" />
        <path d="M52 132C38 129 36 153 53 153" />
        <path d="M66 114C60 104 72 99 66 88M81 114C75 104 87 98 81 86" stroke="#7d93ab" />
        <path d="M146 171V157H238V171ZM154 157V144H230V157ZM160 144V133H222V144Z" fill="var(--card)" />
        {line([[162, 164], [232, 164]], 8)}{line([[166, 151], [224, 151]], 9)}
        <path d="M282 134H334L327 171H289Z" fill="var(--card)" />{line([[279, 134], [337, 134]], 10)}
        <g stroke="#2f8a57">
          <path d="M306 134C304 110 296 96 284 90M308 134C308 104 314 88 326 78M310 134C318 112 334 106 348 112M304 134C292 120 278 122 270 134M348 112C356 122 356 138 352 152M270 134C264 144 264 154 268 162" />
          {[[284, 90, 200, 1], [296, 104, 160, 0.9], [326, 78, -50, 1.05], [313, 98, -160, 0.9], [318, 92, -10, 0.9], [348, 112, -10, 1], [330, 109, -80, 0.85], [354, 132, 30, 0.9], [352, 152, 80, 0.9], [270, 134, 170, 0.9], [266, 148, 140, 0.8], [290, 121, -110, 0.8]].map((l) => leaf(...(l as [number, number, number, number])))}
        </g>
      </g>
    </svg>
  )
}
