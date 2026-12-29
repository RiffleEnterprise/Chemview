// Reads .sdf / .mol / .smi text entirely on the device; nothing is sent anywhere.

export const MAX_FILE_BYTES = 2 * 1024 * 1024
export const MAX_ATOMS = 500
export const SUPPORTED_EXTENSIONS = ['sdf', 'sd', 'mol', 'smi', 'smiles']

export interface ImportedStructure {
  name: string
  fileName: string
  formula: string
  /** what the 2D view draws; null if the structure can't be written as SMILES */
  smiles: string | null
  /** V2000 record for the 3D view; null if the file has no 3D coordinates */
  sdf3d: string | null
  /** number of structures in the file; only the first is shown */
  count: number
}

/** message is meant to be shown to the user */
export class StructureFileError extends Error {}

export function fileExtension(fileName:string){
  return fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase()
}

export async function parseStructureFile(fileName:string, text:string):Promise<ImportedStructure>{
  const extension = fileExtension(fileName)
  if(!SUPPORTED_EXTENSIONS.includes(extension)){
    throw new StructureFileError('Only .sdf, .mol and .smi files can be opened.')
  }
  if(text.length > MAX_FILE_BYTES){
    throw tooLarge()
  }
  if(!text.trim() || text.includes('\u0000')){
    throw unreadable()
  }
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const name = fileName.slice(0, fileName.lastIndexOf('.')) || fileName
  return extension.startsWith('smi') ? parseSmiles(name, fileName, lines) : parseMolfile(name, fileName, lines)
}

function tooLarge(){
  return new StructureFileError(
    `This file is too large. The limit is ${MAX_FILE_BYTES / 1024 / 1024} MB and ${MAX_ATOMS} atoms per structure.`)
}

function unreadable(){
  return new StructureFileError('No chemical structure could be read from this file.')
}

//loaded on demand, it is large
async function chemistry(){
  return (await import('openchemlib')).Molecule
}

async function parseSmiles(name:string, fileName:string, text:string):Promise<ImportedStructure>{
  const entries = text.split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
  //a column header is allowed
  if(/^smiles\b/i.test(entries[0] ?? '')){
    entries.shift()
  }
  const input = entries[0]?.split(/\s+/)[0]
  if(!input){
    throw unreadable()
  }
  if(input.length > MAX_ATOMS * 10){
    throw tooLarge()
  }
  const Molecule = await chemistry()
  let molecule
  try{
    molecule = Molecule.fromSmiles(input)
  }
  catch{
    throw unreadable()
  }
  checkSize(molecule.getAllAtoms())
  return {
    name,
    fileName,
    formula: molecule.getMolecularFormula().formula,
    smiles: molecule.toIsomericSmiles(),
    sdf3d: null,
    count: entries.length
  }
}

async function parseMolfile(name:string, fileName:string, text:string):Promise<ImportedStructure>{
  const records = text.split(/^\$\$\$\$[^\n]*\n?/m).filter(part => part.trim())
  const record = records[0]
  const end = record ? /^M {2}END.*$/m.exec(record) : null
  if(!end){
    throw unreadable()
  }
  const molblock = record.slice(0, end.index + end[0].length)
  const Molecule = await chemistry()
  let molecule
  try{
    molecule = Molecule.fromMolfile(molblock)
  }
  catch{
    throw unreadable()
  }
  const atoms = molecule.getAllAtoms()
  checkSize(atoms)

  //the header says 2D or 3D; if it says neither, look for depth in the coordinates
  const dimension = (molblock.split('\n')[1] ?? '').slice(20, 22)
  let has3d = dimension === '3D'
  for(let atom = 0; !has3d && dimension !== '2D' && atom < atoms; atom++){
    has3d = Math.abs(molecule.getAtomZ(atom)) > 0.001
  }
  //the 3D viewer only reads V2000
  const viewable = molblock.includes('V3000') ? molecule.toMolfile() : molblock

  let smiles:string | null
  try{
    smiles = molecule.toIsomericSmiles() || null
  }
  catch{
    smiles = null
  }
  return {
    name,
    fileName,
    formula: molecule.getMolecularFormula().formula,
    smiles,
    sdf3d: has3d ? viewable.trimEnd() + '\n$$$$\n' : null,
    count: records.length
  }
}

function checkSize(atoms:number){
  if(atoms === 0){
    throw unreadable()
  }
  if(atoms > MAX_ATOMS){
    throw tooLarge()
  }
}
