function readUint16(view, offset) {
  return view.getUint16(offset, true)
}

function readUint32(view, offset) {
  return view.getUint32(offset, true)
}

async function inflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function readZipEntries(buffer) {
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  const entries = new Map()
  let offset = 0

  while (offset + 30 <= view.byteLength && readUint32(view, offset) === 0x04034b50) {
    const method = readUint16(view, offset + 8)
    const compressedSize = readUint32(view, offset + 18)
    const nameLength = readUint16(view, offset + 26)
    const extraLength = readUint16(view, offset + 28)
    const name = new TextDecoder().decode(bytes.slice(offset + 30, offset + 30 + nameLength))
    const start = offset + 30 + nameLength + extraLength
    const compressed = bytes.slice(start, start + compressedSize)
    entries.set(name, method === 0 ? compressed : await inflateRaw(compressed))
    offset = start + compressedSize
  }

  return entries
}

function xmlText(node) {
  return node?.textContent?.trim() ?? ''
}

function columnIndex(reference) {
  const letters = reference.match(/[A-Z]+/i)?.[0] ?? ''
  return [...letters.toUpperCase()].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1
}

function readSharedStrings(document) {
  return Array.from(document.getElementsByTagName('si')).map((item) =>
    Array.from(item.getElementsByTagName('t')).map(xmlText).join(''),
  )
}

function readSheetRows(document, sharedStrings) {
  return Array.from(document.getElementsByTagName('row')).map((row) => {
    const cells = []
    Array.from(row.getElementsByTagName('c')).forEach((cell) => {
      const index = columnIndex(cell.getAttribute('r') ?? '')
      const type = cell.getAttribute('t')
      const valueNode = cell.getElementsByTagName('v')[0]
      const value = valueNode ? xmlText(valueNode) : ''
      const parsed = type === 's' ? sharedStrings[Number(value)] ?? '' : (value !== '' && type !== 'str' ? Number(value) : value)
      cells[index] = Number.isNaN(parsed) ? value : parsed
    })
    return { rowNumber: Number(row.getAttribute('r')), cells }
  })
}

function normalizePath(base, target) {
  const parts = `${base}/${target}`.split('/')
  const result = []
  parts.forEach((part) => {
    if (!part || part === '.') return
    if (part === '..') result.pop()
    else result.push(part)
  })
  return result.join('/')
}

export async function readFirstXlsxSheet(file) {
  const entries = await readZipEntries(await file.arrayBuffer())
  const decoder = new TextDecoder()
  const readText = (path) => entries.has(path) ? decoder.decode(entries.get(path)) : ''
  const workbookText = readText('xl/workbook.xml')
  const relationsText = readText('xl/_rels/workbook.xml.rels')
  if (!workbookText || !relationsText) throw new Error('В файле не найдена книга Excel')

  const workbook = new DOMParser().parseFromString(workbookText, 'application/xml')
  const relations = new DOMParser().parseFromString(relationsText, 'application/xml')
  const sheet = workbook.getElementsByTagName('sheet')[0]
  if (!sheet) throw new Error('В файле нет листов')
  const relationId = sheet.getAttribute('r:id') ?? sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
  const relation = Array.from(relations.getElementsByTagName('Relationship')).find((item) => item.getAttribute('Id') === relationId)
  if (!relation) throw new Error('Не найден первый лист Excel')

  const sheetPath = normalizePath('xl', relation.getAttribute('Target') ?? '')
  const sheetText = readText(sheetPath)
  if (!sheetText) throw new Error('Не удалось прочитать первый лист Excel')
  const sharedText = readText('xl/sharedStrings.xml')
  const sharedStrings = sharedText ? readSharedStrings(new DOMParser().parseFromString(sharedText, 'application/xml')) : []
  const document = new DOMParser().parseFromString(sheetText, 'application/xml')
  return { rows: readSheetRows(document, sharedStrings) }
}
