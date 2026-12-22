/** Bar and gap widths for each Code 128 symbol, 0 to 102, then Start B and Stop. */
const WIDTHS =
  '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131'

const START_B = '211214'
const STOP = '2331112'

/** The text as a real Code 128 barcode. Point a scanner at it. */
export function Barcode({ text, className }: { text: string; className?: string }) {
  const values = [...text].map((ch) => ch.charCodeAt(0) - 32)
  const check = values.reduce((sum, v, i) => sum + v * (i + 1), 104) % 103
  const symbol = (v: number) => WIDTHS.slice(v * 6, v * 6 + 6)
  const runs = START_B + [...values, check].map(symbol).join('') + STOP

  let x = 0
  let d = ''
  ;[...runs].forEach((run, i) => {
    if (i % 2 === 0) d += `M${x} 0h${run}v1h-${run}z`
    x += Number(run)
  })
  return (
    <svg aria-hidden viewBox={`0 0 ${x} 1`} preserveAspectRatio="none" shapeRendering="crispEdges" className={className}>
      <path d={d} fill="currentColor" />
    </svg>
  )
}
